-- 1. Create an account for the signed-in user (they become owner)
create or replace function public.create_account(p_name text, p_website text default null)
returns public.accounts
language plpgsql security definer set search_path = public as $$
declare a public.accounts;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'name required'; end if;
  insert into public.accounts (name, plan, paused, monthly_spend_cap_usd, widget_key, sales_goal, contact_channel, pricing_url)
  values (left(trim(p_name), 120), 'free', false, 5, replace(gen_random_uuid()::text, '-', ''), 'book_call', 'whatsapp', null)
  returning * into a;
  insert into public.account_members (account_id, user_id, role) values (a.id, auth.uid(), 'owner');
  return a;
end $$;
revoke all on function public.create_account(text, text) from public, anon;
grant execute on function public.create_account(text, text) to authenticated;

-- 2. Signed-in users cannot change billing / security columns on their account
create or replace function public.accounts_protect_columns()
returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('request.jwt.claims', true)::json->>'role', '') = 'authenticated'
     and not public.is_platform_admin() then
    new.widget_key := old.widget_key;
    new.plan := old.plan;
    new.monthly_spend_cap_usd := old.monthly_spend_cap_usd;
    new.stripe_account_id := old.stripe_account_id;
    new.shorty_harris_account_ref := old.shorty_harris_account_ref;
  end if;
  return new;
end $$;
drop trigger if exists accounts_protect_columns on public.accounts;
create trigger accounts_protect_columns before update on public.accounts
for each row execute function public.accounts_protect_columns();

-- 3. Allowed website domains for the widget (empty = any, for testing)
alter table public.accounts add column if not exists allowed_domains text[] not null default '{}';
alter table public.accounts add column if not exists website_url text;

-- 4. Public bucket for widget logos; members upload to <account_id>/...
insert into storage.buckets (id, name, public) values ('logos', 'logos', true) on conflict (id) do nothing;
drop policy if exists logos_member_write on storage.objects;
create policy logos_member_write on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists logos_member_update on storage.objects;
create policy logos_member_update on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.is_member(((storage.foldername(name))[1])::uuid));
drop policy if exists logos_member_delete on storage.objects;
create policy logos_member_delete on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and public.is_member(((storage.foldername(name))[1])::uuid));
