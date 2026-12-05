create table if not exists public.kb_gaps (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  thread_id uuid references public.threads(id) on delete set null,
  question text not null,
  page_url text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists kb_gaps_account_idx on public.kb_gaps(account_id, resolved, created_at desc);
alter table public.kb_gaps enable row level security;
drop policy if exists kb_gaps_member on public.kb_gaps;
create policy kb_gaps_member on public.kb_gaps for all using (public.is_member(account_id) or public.is_platform_admin()) with check (public.is_member(account_id) or public.is_platform_admin());

create or replace function public.log_gap(p_account_id uuid, p_thread_id uuid, p_question text, p_page_url text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_account_id is null or coalesce(trim(p_question),'') = '' then return; end if;
  insert into public.kb_gaps(account_id, thread_id, question, page_url)
  values (p_account_id, p_thread_id, left(trim(p_question), 500), left(coalesce(p_page_url,''), 500));
end $$;
revoke all on function public.log_gap(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.log_gap(uuid,uuid,text,text) to service_role;
