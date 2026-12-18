-- Read-only access for signed-in owners to their own AI closer data.
-- Adds one link column, one helper function, SELECT grants and SELECT-only row rules.
-- No INSERT, UPDATE or DELETE is granted. n8n keeps writing with the service role as before.
-- Secrets stay hidden: closer.accounts.intake_secret and closer.drafts.token are not granted,
-- so the app must list columns instead of select("*") on those two tables.
-- closer.auto_sends (no row security) and closer.holidays are not exposed.

-- 1. Link a closer account to the dashboard account whose members may read it.
alter table closer.accounts
  add column if not exists app_account_id uuid references public.accounts(id) on delete set null;
create index if not exists closer_accounts_app_account_id_idx on closer.accounts (app_account_id);

-- 2. Can the signed-in user read this closer account?
create or replace function closer.can_read_account(p_closer_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from closer.accounts a
    where a.id = p_closer_account_id
      and a.app_account_id is not null
      and public.is_member(a.app_account_id)
  );
$$;
revoke all on function closer.can_read_account(uuid) from public, anon;
grant execute on function closer.can_read_account(uuid) to authenticated;

-- 3. Read-only grants for signed-in users.
grant usage on schema closer to authenticated;
grant select (id, name, owner_email, booking_link, sender_gmail, source_client_id, mode, created_at,
              enabled, send_mode, daily_send_limit, auto_min_confidence, send_window_start,
              send_window_end, force_recipient, app_account_id)
  on closer.accounts to authenticated;
grant select on closer.deals, closer.deal_events, closer.deal_messages, closer.feedback,
                closer.qa_answers, closer.products, closer.escalation_rules
  to authenticated;
grant select (id, deal_id, trigger_msg_id, reply_type, body, reason, confidence, claim_check, escalate,
              status, token_expires_at, created_at, decided_at, gmail_draft_id, gmail_thread_id,
              wake_date, sent_body, edited, sent_at, sent_msg_id, auto_sent, auto_queued, auto_reason)
  on closer.drafts to authenticated;

-- 4. SELECT-only row rules: members see only their own account's rows.
create policy "members read own closer account" on closer.accounts
  for select to authenticated using (closer.can_read_account(id));
create policy "members read own deals" on closer.deals
  for select to authenticated using (closer.can_read_account(account_id));
create policy "members read own products" on closer.products
  for select to authenticated using (closer.can_read_account(account_id));
create policy "members read own saved answers" on closer.qa_answers
  for select to authenticated using (closer.can_read_account(account_id));
create policy "members read own escalation rules" on closer.escalation_rules
  for select to authenticated using (closer.can_read_account(account_id));
create policy "members read own feedback" on closer.feedback
  for select to authenticated using (closer.can_read_account(account_id));
create policy "members read own deal events" on closer.deal_events
  for select to authenticated using (exists (select 1 from closer.deals d where d.id = deal_id and closer.can_read_account(d.account_id)));
create policy "members read own deal messages" on closer.deal_messages
  for select to authenticated using (exists (select 1 from closer.deals d where d.id = deal_id and closer.can_read_account(d.account_id)));
create policy "members read own drafts" on closer.drafts
  for select to authenticated using (exists (select 1 from closer.deals d where d.id = deal_id and closer.can_read_account(d.account_id)));

-- 5. Link the test closer account (Northfield Bookkeeping, owner marcustheofficial)
--    to the dashboard account that the same person owns ("Shorty Harris").
update closer.accounts
  set app_account_id = '1fbf9a70-3178-4b1a-addd-922e2b65f4df'
  where id = '6e685eb8-358c-407e-88f2-86e093f9dc8f' and app_account_id is null;

-- To undo:
-- drop policy "members read own closer account" on closer.accounts;
-- drop policy "members read own deals" on closer.deals;
-- drop policy "members read own products" on closer.products;
-- drop policy "members read own saved answers" on closer.qa_answers;
-- drop policy "members read own escalation rules" on closer.escalation_rules;
-- drop policy "members read own feedback" on closer.feedback;
-- drop policy "members read own deal events" on closer.deal_events;
-- drop policy "members read own deal messages" on closer.deal_messages;
-- drop policy "members read own drafts" on closer.drafts;
-- revoke select on all tables in schema closer from authenticated;
-- revoke usage on schema closer from authenticated;
-- drop function closer.can_read_account(uuid);
-- alter table closer.accounts drop column app_account_id;
