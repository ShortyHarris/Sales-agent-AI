-- Conflicting knowledge. After a source is learned, the KB Conflict Check workflow compares it with the
-- closest passages from other sources and files any disagreement as a suggestion (kb_gaps, source 'conflict'),
-- so the owner decides which is right. Additive only.

alter table public.kb_gaps drop constraint if exists kb_gaps_source_check;
alter table public.kb_gaps add constraint kb_gaps_source_check check (source in ('agent','team_reply','conflict'));
alter table public.kb_gaps
  add column if not exists conflict_document_id uuid references public.documents(id) on delete set null,
  add column if not exists conflict_detail jsonb;

alter table public.documents add column if not exists conflicts_checked_at timestamptz;

-- Owner-written vs website, used in labels and ranking.
create or replace function public.kb_is_website(p_source_type text) returns boolean
language sql immutable set search_path = '' as $$ select p_source_type in ('url','crawl','sitemap') $$;

-- Learned again: check it again, and close the old disagreements about it (they may be fixed now).
create or replace function public.kb_conflicts_on_relearn() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'indexed' and old.status is distinct from 'indexed' then
    new.conflicts_checked_at := null;
    update public.kb_gaps set status = 'dismissed', dismiss_reason = 'A source was learned again'
     where source = 'conflict' and status = 'open' and (document_id = new.id or conflict_document_id = new.id);
  end if;
  return new;
end $$;
drop trigger if exists documents_conflicts_on_relearn on public.documents;
create trigger documents_conflicts_on_relearn before update of status on public.documents
  for each row execute function public.kb_conflicts_on_relearn();

-- Removed: nothing left to disagree with.
create or replace function public.kb_conflicts_on_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.kb_gaps set status = 'dismissed', dismiss_reason = 'A source was removed'
   where source = 'conflict' and status = 'open' and (document_id = old.id or conflict_document_id = old.id);
  return old;
end $$;
drop trigger if exists documents_conflicts_on_delete on public.documents;
create trigger documents_conflicts_on_delete before delete on public.documents
  for each row execute function public.kb_conflicts_on_delete();

-- Learned sources not yet checked, for accounts that are on and under their monthly cap.
create or replace function public.docs_to_conflict_check(p_limit integer default 3)
returns table(document_id uuid, account_id uuid)
language sql security definer set search_path = '' as $$
  select d.id, d.account_id
  from public.documents d
  join public.accounts a on a.id = d.account_id and not a.paused
  where d.status = 'indexed' and d.conflicts_checked_at is null
    and exists (select 1 from public.kb_chunks c where c.document_id = d.id)
    and (select coalesce(sum(sl.cost_usd), 0) from public.spend_log sl
          where sl.account_id = d.account_id and sl.created_at >= date_trunc('month', now())) < a.monthly_spend_cap_usd
  order by d.updated_at
  limit greatest(1, least(coalesce(p_limit, 3), 10));
$$;

-- One source's passages, each with the closest passages from the account's other learned sources.
create or replace function public.kb_conflict_context(p_document_id uuid)
returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'document_id', d.id,
    'account_id', d.account_id,
    'product_id', d.product_id,
    'title', d.title,
    'kind', case when public.kb_is_website(d.source_type) then 'website page' else 'written by the business' end,
    'pairs', coalesce((
      select jsonb_agg(jsonb_build_object('text', left(c.content, 1200), 'near', n.near) order by c.chunk_index)
      from (select * from public.kb_chunks where document_id = d.id order by chunk_index limit 8) c
      cross join lateral (
        select coalesce(jsonb_agg(jsonb_build_object('document_id', o.document_id, 'title', o.title, 'kind', o.kind, 'text', o.text)), '[]'::jsonb) near
        from (
          select oc.document_id, od.title,
                 case when public.kb_is_website(od.source_type) then 'website page' else 'written by the business' end kind,
                 left(oc.content, 1200) text
          from public.kb_chunks oc join public.documents od on od.id = oc.document_id
          where oc.account_id = d.account_id and oc.document_id <> d.id and od.status = 'indexed'
            and (oc.embedding operator(extensions.<=>) c.embedding) < 0.35
          order by oc.embedding operator(extensions.<=>) c.embedding
          limit 3) o
      ) n
      where jsonb_array_length(n.near) > 0), '[]'::jsonb)
  )
  from public.documents d where d.id = p_document_id;
$$;

-- Files the disagreements found (skipping ones already open for the same two sources) and marks the source checked.
create or replace function public.save_kb_conflicts(p_account_id uuid, p_document_id uuid, p_items jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_doc public.documents%rowtype;
  v_other public.documents%rowtype;
  v_item jsonb;
  v_topic text;
  v_count integer := 0;
begin
  select * into v_doc from public.documents where id = p_document_id and account_id = p_account_id;
  if not found then return 0; end if;
  for v_item in select * from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) loop
    v_topic := left(trim(coalesce(v_item->>'topic', '')), 300);
    if v_topic = '' or coalesce(v_item->>'other_document_id', '') !~ '^[0-9a-f-]{36}$' then continue; end if;
    select * into v_other from public.documents
     where id = (v_item->>'other_document_id')::uuid and account_id = p_account_id and id <> p_document_id;
    if not found then continue; end if;
    if exists (select 1 from public.kb_gaps g
                where g.account_id = p_account_id and g.source = 'conflict' and g.status = 'open'
                  and ((g.document_id = v_doc.id and g.conflict_document_id = v_other.id)
                    or (g.document_id = v_other.id and g.conflict_document_id = v_doc.id))
                  and extensions.similarity(g.question, v_topic) > 0.35) then continue; end if;
    insert into public.kb_gaps(account_id, question, source, document_id, conflict_document_id, product_id, conflict_detail)
    values (p_account_id, v_topic, 'conflict', v_doc.id, v_other.id, coalesce(v_doc.product_id, v_other.product_id),
            jsonb_build_object(
              'this_says', left(coalesce(v_item->>'this_says', ''), 400),
              'other_says', left(coalesce(v_item->>'other_says', ''), 400),
              'this_title', v_doc.title, 'other_title', v_other.title,
              'this_website', public.kb_is_website(v_doc.source_type), 'other_website', public.kb_is_website(v_other.source_type),
              'this_url', v_doc.source_url, 'other_url', v_other.source_url));
    v_count := v_count + 1;
    exit when v_count >= 5;
  end loop;
  update public.documents set conflicts_checked_at = now() where id = p_document_id;
  return v_count;
end $$;

revoke all on function public.docs_to_conflict_check(integer) from public, anon, authenticated;
revoke all on function public.kb_conflict_context(uuid) from public, anon, authenticated;
revoke all on function public.save_kb_conflicts(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.docs_to_conflict_check(integer) to service_role;
grant execute on function public.kb_conflict_context(uuid) to service_role;
grant execute on function public.save_kb_conflicts(uuid, uuid, jsonb) to service_role;

-- Uploaded files, Q&A, notes and taught answers all count as the business's own words; only crawled pages are "website".
create or replace function public.match_kb_chunks(p_account uuid, p_embedding extensions.vector, p_query text, p_product uuid default null::uuid, p_limit integer default 6)
returns table(content text, document_id uuid, title text, source_url text, linkable boolean, product_id uuid, score double precision)
language sql stable security definer set search_path to 'public' as $function$
  with q as (
    select websearch_to_tsquery('english',
             regexp_replace(trim(regexp_replace(coalesce(p_query, ''), '[^[:alnum:][:space:]]', ' ', 'g')), '\s+', ' or ', 'g')) tsq),
  sem as (
    select c.id, row_number() over (order by c.embedding operator(extensions.<=>) p_embedding) rk
      from public.kb_chunks c join public.documents d on d.id = c.document_id
     where c.account_id = p_account and d.status <> 'awaiting_review'
     order by c.embedding operator(extensions.<=>) p_embedding limit 20),
  kw as (
    select c.id, row_number() over (order by ts_rank(c.fts, q.tsq) desc) rk
      from q, public.kb_chunks c join public.documents d on d.id = c.document_id
     where c.account_id = p_account and d.status <> 'awaiting_review'
       and c.fts @@ q.tsq
     order by ts_rank(c.fts, q.tsq) desc limit 20),
  fused as (
    select id, sum(1.0 / (60 + rk)) rrf from (
      select id, rk from sem union all select id, rk from kw) u group by id)
  select case when not public.kb_is_website(d.source_type)
              then '[Written by the business. If a website page says something different, use this.]' || chr(10) || c.content
              else '[From a website page. If the business''s own written answer says something different, use that instead.]' || chr(10) || c.content
         end,
         c.document_id, d.title, d.source_url, d.linkable, c.product_id,
         (f.rrf * case when p_product is not null and c.product_id = p_product then 1.3
                       when p_product is not null and c.product_id is null then 1.15
                       else 1.0 end
                * case when not public.kb_is_website(d.source_type) then 1.25 else 1.0 end)::double precision score
    from fused f join public.kb_chunks c on c.id = f.id join public.documents d on d.id = c.document_id
   order by score desc limit least(coalesce(p_limit, 6), 20);
$function$;
