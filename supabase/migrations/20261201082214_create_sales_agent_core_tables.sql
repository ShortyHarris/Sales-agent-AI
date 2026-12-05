-- Superseded by the next migration (placeholder tables were dropped). Kept for history.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text,
  email text,
  phone text,
  company text,
  source text not null default 'chat_widget',
  status text not null default 'new'
    check (status in ('new','engaged','qualified','handed_off','closed_won','closed_lost','unsubscribed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index leads_email_key on public.leads (lower(email)) where email is not null;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  channel text not null default 'chat_widget'
    check (channel in ('chat_widget','email','whatsapp','other')),
  session_id text,
  status text not null default 'open'
    check (status in ('open','waiting','handed_off','closed')),
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index conversations_lead_id_idx on public.conversations (lead_id);
create unique index conversations_session_key on public.conversations (session_id) where session_id is not null;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user','agent','human','system')),
  content text not null,
  model text,
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create trigger leads_set_updated_at before update on public.leads
  for each row execute function public.set_updated_at();
create trigger conversations_set_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

alter table public.leads enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
