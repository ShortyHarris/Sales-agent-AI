create table if not exists public.page_nudges (
  account_id uuid not null references public.accounts(id) on delete cascade,
  page_path text not null,
  nudge text not null,
  chips jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  primary key (account_id, page_path)
);

alter table public.page_nudges enable row level security;

create policy page_nudges_member on public.page_nudges
  for all
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
