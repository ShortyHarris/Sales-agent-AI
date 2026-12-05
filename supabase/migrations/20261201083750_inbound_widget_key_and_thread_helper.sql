alter table public.accounts
  add column if not exists widget_key text not null default replace(gen_random_uuid()::text, '-', '');
create unique index if not exists accounts_widget_key_key on public.accounts (widget_key);

create or replace function public.get_or_create_thread(
  p_account_id uuid,
  p_channel text,
  p_external_id text,
  p_contact_email text default null
)
returns table (id uuid, status text, contact_email text)
language sql
set search_path = ''
as $$
  insert into public.threads as t (account_id, channel, external_id, contact_email)
  values (p_account_id, p_channel, p_external_id, p_contact_email)
  on conflict (account_id, channel, external_id) where external_id is not null
  do update set
    contact_email = coalesce(excluded.contact_email, t.contact_email),
    updated_at = now()
  returning t.id, t.status, t.contact_email;
$$;

revoke execute on function public.get_or_create_thread(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.get_or_create_thread(uuid, text, text, text) to service_role;
