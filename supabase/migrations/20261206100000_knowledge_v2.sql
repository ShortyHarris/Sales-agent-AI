-- Knowledge v2: additive schema, storage, search, gap grouping, indexing trigger.
-- Live schema inspected first: HNSW index on kb_chunks.embedding and ON DELETE CASCADE on
-- kb_chunks.document_id already exist, so they are not recreated. Vector operators live in
-- the "extensions" schema.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pg_net with schema extensions;

-- ---------- documents ----------
alter table public.documents
  add column if not exists source_type text not null default 'text'
    check (source_type in ('file','url','crawl','sitemap','text','qa','template','csv','inbox_reply','gap')),
  add column if not exists content text,
  add column if not exists questions text[] not null default '{}',
  add column if not exists storage_path text,
  add column if not exists mime text,
  add column if not exists byte_size integer,
  add column if not exists error text,
  add column if not exists chunk_count integer not null default 0,
  add column if not exists topics text[] not null default '{}',
  add column if not exists quality jsonb not null default '{}'::jsonb,
  add column if not exists parent_id uuid references public.documents(id) on delete cascade,
  add column if not exists linkable boolean not null default false,
  add column if not exists crawl_options jsonb,
  add column if not exists refresh_interval text not null default 'never'
    check (refresh_interval in ('never','weekly')),
  add column if not exists last_synced_at timestamptz,
  add column if not exists content_hash text,
  add column if not exists created_by uuid references auth.users(id),
  add column if not exists updated_at timestamptz not null default now();

alter table public.documents drop constraint if exists documents_status_check;
alter table public.documents add constraint documents_status_check
  check (status in ('pending','reading','learning','indexed','failed','awaiting_review'));

create index if not exists documents_parent_idx on public.documents(parent_id);

-- Backfill from existing data.
update public.documents d set chunk_count = c.n, last_synced_at = coalesce(d.last_synced_at, d.created_at)
  from (select document_id, count(*)::int n from public.kb_chunks group by document_id) c
 where c.document_id = d.id and d.status = 'indexed';
update public.documents set source_type = 'url' where source_url is not null and source_type = 'text';
-- 10.2: old pending rows with nothing to learn from.
update public.documents set status = 'failed', error = 'Please re-add this item'
 where status = 'pending' and content is null and source_url is null;

create or replace function public.kb_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists documents_touch_updated_at on public.documents;
create trigger documents_touch_updated_at before update on public.documents
  for each row execute function public.kb_touch_updated_at();

-- ---------- kb_chunks ----------
alter table public.kb_chunks
  add column if not exists chunk_index integer not null default 0,
  add column if not exists fts tsvector generated always as (to_tsvector('english'::regconfig, content)) stored;
create index if not exists kb_chunks_fts_idx on public.kb_chunks using gin (fts);
create index if not exists kb_chunks_account_product_idx on public.kb_chunks (account_id, product_id);

-- ---------- kb_gaps ----------
alter table public.kb_gaps
  add column if not exists times_asked integer not null default 1,
  add column if not exists last_asked_at timestamptz not null default now(),
  add column if not exists status text not null default 'open'
    check (status in ('open','answered','dismissed')),
  add column if not exists product_id uuid references public.products(id) on delete set null,
  add column if not exists document_id uuid references public.documents(id) on delete set null,
  add column if not exists source text not null default 'agent'
    check (source in ('agent','team_reply')),
  add column if not exists suggested_answer text,
  add column if not exists dismiss_reason text;
update public.kb_gaps set status = case when resolved then 'answered' else 'open' end, last_asked_at = created_at;
create index if not exists kb_gaps_question_trgm on public.kb_gaps using gin (question extensions.gin_trgm_ops);
create index if not exists kb_gaps_status_idx on public.kb_gaps (account_id, status, times_asked desc);

-- Keep the old boolean in step with status so existing readers keep working.
create or replace function public.kb_gaps_sync_resolved() returns trigger
language plpgsql set search_path = '' as $$
begin new.resolved = (new.status <> 'open'); return new; end $$;
drop trigger if exists kb_gaps_sync_resolved on public.kb_gaps;
create trigger kb_gaps_sync_resolved before insert or update on public.kb_gaps
  for each row execute function public.kb_gaps_sync_resolved();

-- ---------- exam ----------
create table if not exists public.kb_exam_questions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  question text not null,
  must_mention text[] not null default '{}',
  last_result text check (last_result in ('pass','fail')),
  last_answer text,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists kb_exam_account_idx on public.kb_exam_questions(account_id);
alter table public.kb_exam_questions enable row level security;
drop policy if exists kb_exam_member on public.kb_exam_questions;
create policy kb_exam_member on public.kb_exam_questions for all
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());

-- ---------- activity ----------
create table if not exists public.kb_activity (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  kind text not null,  -- learned | failed | synced | answered | exam
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists kb_activity_account_idx on public.kb_activity(account_id, created_at desc);
alter table public.kb_activity enable row level security;
drop policy if exists kb_activity_select on public.kb_activity;
create policy kb_activity_select on public.kb_activity for select
  using (public.is_member(account_id) or public.is_platform_admin());
-- No insert policy: rows come from the service role (n8n) and security definer triggers.

-- Log "Answered: ..." when a suggestion is answered.
create or replace function public.kb_gap_answered_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'answered' and old.status is distinct from 'answered' then
    insert into public.kb_activity(account_id, document_id, kind, message)
    values (new.account_id, new.document_id, 'answered', 'Answered: ' || left(new.question, 120));
  end if;
  return new;
end $$;
drop trigger if exists kb_gaps_answered_activity on public.kb_gaps;
create trigger kb_gaps_answered_activity after update of status on public.kb_gaps
  for each row execute function public.kb_gap_answered_activity();

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('knowledge', 'knowledge', false, 20971520, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain','text/markdown','text/csv','application/csv','application/vnd.ms-excel'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types, public = false;

create or replace function public.kb_path_is_member(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(p_name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     and public.is_member(split_part(p_name, '/', 1)::uuid);
$$;
revoke all on function public.kb_path_is_member(text) from public, anon;
grant execute on function public.kb_path_is_member(text) to authenticated, service_role;

drop policy if exists knowledge_insert on storage.objects;
drop policy if exists knowledge_select on storage.objects;
drop policy if exists knowledge_delete on storage.objects;
create policy knowledge_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'knowledge' and public.kb_path_is_member(name));
create policy knowledge_select on storage.objects for select to authenticated
  using (bucket_id = 'knowledge' and public.kb_path_is_member(name));
create policy knowledge_delete on storage.objects for delete to authenticated
  using (bucket_id = 'knowledge' and public.kb_path_is_member(name));

-- ---------- indexing trigger ----------
-- Needs a Vault secret named kb_ingest_secret (same value as the n8n webhook check).
-- Without it the row simply stays pending and nothing is sent.
create or replace function public.kb_enqueue_document() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_secret text; v_parent text;
begin
  if new.status <> 'pending' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'pending' then return new; end if;
  if new.parent_id is not null then
    select status into v_parent from public.documents where id = new.parent_id;
    if v_parent = 'awaiting_review' then return new; end if;
  end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'kb_ingest_secret' limit 1;
  if v_secret is null then
    raise warning 'kb_ingest_secret missing in Vault; document % left pending', new.id;
    return new;
  end if;
  perform net.http_post(
    url := 'https://agent.shortyharris.com/webhook/kb-ingest',
    body := jsonb_build_object('document_id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-kb-secret', v_secret),
    timeout_milliseconds := 5000);
  return new;
end $$;
revoke all on function public.kb_enqueue_document() from public, anon, authenticated;
drop trigger if exists documents_enqueue on public.documents;
create trigger documents_enqueue after insert or update of status on public.documents
  for each row when (new.status = 'pending') execute function public.kb_enqueue_document();

-- Parent (crawl/sitemap) aggregation: when every child has settled, the parent is indexed.
create or replace function public.kb_aggregate_parent() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_open int; v_chunks int; v_failed int;
begin
  if new.parent_id is null or new.status in ('pending','reading','learning') then return new; end if;
  select count(*) filter (where status in ('pending','reading','learning')),
         coalesce(sum(chunk_count),0), count(*) filter (where status = 'failed')
    into v_open, v_chunks, v_failed
    from public.documents where parent_id = new.parent_id;
  if v_open = 0 then
    update public.documents set status = 'indexed', chunk_count = v_chunks, last_synced_at = now(),
      error = case when v_failed > 0 then v_failed || ' page(s) could not be read' else null end
     where id = new.parent_id and status in ('learning','reading','indexed');
  end if;
  return new;
end $$;
revoke all on function public.kb_aggregate_parent() from public, anon, authenticated;
drop trigger if exists documents_aggregate_parent on public.documents;
create trigger documents_aggregate_parent after update of status on public.documents
  for each row execute function public.kb_aggregate_parent();

-- ---------- hybrid search ----------
create or replace function public.match_kb_chunks(
  p_account uuid, p_embedding extensions.vector(1536), p_query text,
  p_product uuid default null, p_limit int default 6)
returns table (content text, document_id uuid, title text, source_url text, linkable boolean,
               product_id uuid, score double precision)
language sql stable security definer set search_path = public as $$
  with sem as (
    select c.id, row_number() over (order by c.embedding operator(extensions.<=>) p_embedding) rk
      from public.kb_chunks c join public.documents d on d.id = c.document_id
     where c.account_id = p_account and d.status = 'indexed'
     order by c.embedding operator(extensions.<=>) p_embedding limit 20),
  kw as (
    select c.id, row_number() over (order by ts_rank(c.fts, websearch_to_tsquery('english', p_query)) desc) rk
      from public.kb_chunks c join public.documents d on d.id = c.document_id
     where c.account_id = p_account and d.status = 'indexed'
       and c.fts @@ websearch_to_tsquery('english', p_query)
     order by ts_rank(c.fts, websearch_to_tsquery('english', p_query)) desc limit 20),
  fused as (
    select id, sum(1.0 / (60 + rk)) rrf from (
      select id, rk from sem union all select id, rk from kw) u group by id)
  select c.content, c.document_id, d.title, d.source_url, d.linkable, c.product_id,
         (f.rrf * case when p_product is not null and c.product_id = p_product then 1.3
                       when p_product is not null and c.product_id is null then 1.15
                       else 1.0 end)::double precision score
    from fused f join public.kb_chunks c on c.id = f.id join public.documents d on d.id = c.document_id
   order by score desc limit least(coalesce(p_limit, 6), 20);
$$;
revoke all on function public.match_kb_chunks(uuid, extensions.vector, text, uuid, int) from public, anon, authenticated;
grant execute on function public.match_kb_chunks(uuid, extensions.vector, text, uuid, int) to service_role;

-- ---------- gap grouping ----------
create or replace function public.kb_record_gap(
  p_account uuid, p_thread uuid, p_question text, p_page_url text, p_product uuid default null,
  p_source text default 'agent', p_suggested text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_q text := left(trim(coalesce(p_question,'')), 500); v_id uuid;
begin
  if p_account is null or v_q = '' then return; end if;
  select id into v_id from public.kb_gaps
   where account_id = p_account and status = 'open'
     and extensions.similarity(question, v_q) > 0.55
   order by extensions.similarity(question, v_q) desc limit 1;
  if v_id is not null then
    update public.kb_gaps set times_asked = times_asked + 1, last_asked_at = now(),
      suggested_answer = coalesce(suggested_answer, p_suggested),
      product_id = coalesce(product_id, p_product),
      source = case when p_source = 'team_reply' then 'team_reply' else source end
     where id = v_id;
  else
    insert into public.kb_gaps(account_id, thread_id, question, page_url, product_id, source, suggested_answer)
    values (p_account, p_thread, v_q, left(coalesce(p_page_url,''), 500), p_product, p_source, p_suggested);
  end if;
end $$;
revoke all on function public.kb_record_gap(uuid,uuid,text,text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.kb_record_gap(uuid,uuid,text,text,uuid,text,text) to service_role;

-- The existing Inbound Chat calls log_gap; make it group too until the workflow is switched.
create or replace function public.log_gap(p_account_id uuid, p_thread_id uuid, p_question text, p_page_url text)
returns void language sql security definer set search_path = '' as $$
  select public.kb_record_gap(p_account_id, p_thread_id, p_question, p_page_url, null, 'agent', null);
$$;

-- ---------- learn from team replies (10.4) ----------
create or replace function public.kb_team_reply_gap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_q text;
begin
  if new.role <> 'human' or coalesce(trim(new.content),'') = '' then return new; end if;
  select content into v_q from public.messages
   where thread_id = new.thread_id and role = 'user' and created_at <= new.created_at
   order by created_at desc limit 1;
  if v_q is null or position('?' in v_q) = 0 then return new; end if;
  perform public.kb_record_gap(new.account_id, new.thread_id, v_q, null, null, 'team_reply', new.content);
  return new;
end $$;
revoke all on function public.kb_team_reply_gap() from public, anon, authenticated;
drop trigger if exists messages_team_reply_gap on public.messages;
create trigger messages_team_reply_gap after insert on public.messages
  for each row when (new.role = 'human') execute function public.kb_team_reply_gap();

-- ---------- realtime ----------
do $$ declare t text; begin
  foreach t in array array['documents','kb_activity','kb_gaps','kb_exam_questions'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
