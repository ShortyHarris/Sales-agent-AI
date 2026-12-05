alter table public.accounts
  add column if not exists sales_goal text not null default 'book_call',
  add column if not exists signup_link text,
  add column if not exists business_phone text,
  add column if not exists business_whatsapp text;
alter table public.accounts drop constraint if exists accounts_sales_goal_check;
alter table public.accounts add constraint accounts_sales_goal_check check (sales_goal in ('checkout','book_call','signup','callback'));

alter table public.products add column if not exists next_step text;
alter table public.products drop constraint if exists products_next_step_check;
alter table public.products add constraint products_next_step_check check (next_step is null or next_step in ('checkout','book_call','signup','callback'));

alter table public.threads
  add column if not exists contact_phone text,
  add column if not exists preferred_contact text;
alter table public.threads drop constraint if exists threads_preferred_contact_check;
alter table public.threads add constraint threads_preferred_contact_check check (preferred_contact is null or preferred_contact in ('call','whatsapp','email'));

alter table public.approvals drop constraint if exists approvals_kind_check;
alter table public.approvals add constraint approvals_kind_check check (kind in ('refund','discount','dispute','custom_deal','other','lead'));

-- save_lead first version (replaced in 20261201101058 and 20261201103503)

-- Test-account seed (no-op on a fresh database)
update public.accounts set sales_goal = 'book_call', business_phone = '+260970000000', business_whatsapp = '+260970000000'
 where id = '4ebfe492-ea84-4a41-8286-504e710a27d3';
update public.products set next_step = case when name ilike '%starter%' then 'checkout' else 'book_call' end
 where account_id = '4ebfe492-ea84-4a41-8286-504e710a27d3';
