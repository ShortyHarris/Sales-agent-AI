-- Replace the early placeholder tables (empty) with the MVP plan schema.
drop table if exists public.messages cascade;
drop table if exists public.conversations cascade;
drop table if exists public.leads cascade;

create extension if not exists vector with schema extensions;

-- ===== Tenancy =====
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan text not null default 'starter',
  booking_link text,
  stripe_account_id text,
  shorty_harris_account_ref text,
  monthly_spend_cap_usd numeric(10,2) not null default 20,
  paused boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.account_members (
  account_id uuid not null references public.accounts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  created_at timestamptz not null default now(),
  primary key (account_id, user_id)
);
create index account_members_user_idx on public.account_members (user_id);

create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_member(p_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.account_members m
    where m.account_id = p_account_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.platform_admins a where a.user_id = (select auth.uid()));
$$;

revoke execute on function public.is_member(uuid) from public, anon;
revoke execute on function public.is_platform_admin() from public, anon;
grant execute on function public.is_member(uuid) to authenticated, service_role;
grant execute on function public.is_platform_admin() to authenticated, service_role;

-- ===== Catalogue and knowledge base =====
create table public.products (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  name text not null,
  description text,
  price_text text,
  checkout_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index products_account_idx on public.products (account_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  source_url text,
  status text not null default 'pending' check (status in ('pending','indexed','failed')),
  created_at timestamptz not null default now()
);
create index documents_account_idx on public.documents (account_id);
create index documents_product_idx on public.documents (product_id);

create table public.kb_chunks (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  content text not null,
  embedding extensions.vector(1536),
  created_at timestamptz not null default now()
);
create index kb_chunks_account_idx on public.kb_chunks (account_id);
create index kb_chunks_document_idx on public.kb_chunks (document_id);
create index kb_chunks_product_idx on public.kb_chunks (product_id);
create index kb_chunks_embedding_idx on public.kb_chunks using hnsw (embedding extensions.vector_cosine_ops);

-- ===== Conversations =====
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  channel text not null check (channel in ('chat_widget','email','other')),
  external_id text,
  contact_name text,
  contact_email text,
  status text not null default 'open' check (status in ('open','paused','escalated','closed')),
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index threads_external_key on public.threads (account_id, channel, external_id) where external_id is not null;
create index threads_account_idx on public.threads (account_id, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  thread_id uuid not null references public.threads(id) on delete cascade,
  role text not null check (role in ('user','agent','human','system')),
  content text not null,
  model text,
  created_at timestamptz not null default now()
);
create index messages_thread_idx on public.messages (thread_id, created_at);
create index messages_account_idx on public.messages (account_id);

-- ===== Safety, approvals, cost =====
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  thread_id uuid references public.threads(id) on delete set null,
  kind text not null check (kind in ('refund','discount','dispute','custom_deal','other')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index approvals_account_idx on public.approvals (account_id, status);
create index approvals_thread_idx on public.approvals (thread_id);
create index approvals_decided_by_idx on public.approvals (decided_by);

create table public.suppression (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  email text not null,
  reason text not null default 'unsubscribed',
  created_at timestamptz not null default now()
);
create unique index suppression_key on public.suppression (account_id, lower(email));

create table public.spend_log (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  thread_id uuid references public.threads(id) on delete set null,
  kind text not null check (kind in ('llm','embedding','shorty_harris','other')),
  provider text,
  tokens_in integer,
  tokens_out integer,
  cost_usd numeric(10,6) not null default 0,
  created_at timestamptz not null default now()
);
create index spend_log_account_idx on public.spend_log (account_id, created_at desc);
create index spend_log_thread_idx on public.spend_log (thread_id);

create trigger threads_set_updated_at before update on public.threads
  for each row execute function public.set_updated_at();

-- ===== Row-level security: members see only their own account =====
alter table public.accounts enable row level security;
alter table public.account_members enable row level security;
alter table public.platform_admins enable row level security;
alter table public.products enable row level security;
alter table public.documents enable row level security;
alter table public.kb_chunks enable row level security;
alter table public.threads enable row level security;
alter table public.messages enable row level security;
alter table public.approvals enable row level security;
alter table public.suppression enable row level security;
alter table public.spend_log enable row level security;

create policy accounts_member on public.accounts for all to authenticated
  using (public.is_member(id) or public.is_platform_admin())
  with check (public.is_member(id) or public.is_platform_admin());

create policy members_self on public.account_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin());

create policy admins_self on public.platform_admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy products_member on public.products for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy documents_member on public.documents for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy kb_chunks_member on public.kb_chunks for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy threads_member on public.threads for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy messages_member on public.messages for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy approvals_member on public.approvals for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy suppression_member on public.suppression for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
create policy spend_log_member on public.spend_log for select to authenticated
  using (public.is_member(account_id) or public.is_platform_admin());

-- ===== kb_search: always scoped to one account =====
create or replace function public.kb_match(
  p_account_id uuid,
  p_embedding extensions.vector(1536),
  p_limit integer default 5,
  p_product_id uuid default null
)
returns table (id uuid, content text, product_id uuid, similarity double precision)
language sql
stable
set search_path = ''
as $$
  select c.id, c.content, c.product_id,
         1 - (c.embedding operator(extensions.<=>) p_embedding) as similarity
  from public.kb_chunks c
  where c.account_id = p_account_id
    and (p_product_id is null or c.product_id = p_product_id)
  order by c.embedding operator(extensions.<=>) p_embedding
  limit least(coalesce(p_limit, 5), 20);
$$;
revoke execute on function public.kb_match(uuid, extensions.vector, integer, uuid) from public, anon;
grant execute on function public.kb_match(uuid, extensions.vector, integer, uuid) to authenticated, service_role;
