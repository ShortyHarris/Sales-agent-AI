-- Closer accounts made from Shorty Harris clients (the "Sales agent" switch in Shorty Harris).
-- NOT APPLIED YET. Additive: the Northfield demo account and every closer workflow keep working.
--
-- closer.accounts.gmail_via   where the closer writes Gmail drafts for this account:
--                             'demo_mailbox'  = the one n8n Gmail credential (Northfield demo, today)
--                             'shorty_harris' = the client's own Gmail through Shorty Harris' gmail-client
-- closer.accounts.close_type  what the closer works toward. First version: booked_call only (the
--                             client picked "Book meetings" when turning the agent on).
-- closer.sync_sh_account(p)   creates or refreshes the account and its product from a Shorty Harris
--                             client profile. Called by the "Closer 7 - Shorty Harris hand-off" workflow.

alter table closer.accounts
  add column if not exists gmail_via text not null default 'demo_mailbox',
  add column if not exists sh_synced_at timestamptz,
  add column if not exists close_type text not null default 'booked_call';

alter table closer.accounts drop constraint if exists accounts_close_type_check;
alter table closer.accounts add constraint accounts_close_type_check check (close_type in ('booked_call'));

alter table closer.accounts drop constraint if exists accounts_gmail_via_check;
alter table closer.accounts add constraint accounts_gmail_via_check check (gmail_via in ('demo_mailbox', 'shorty_harris'));

-- One closer account per Shorty Harris client.
create unique index if not exists closer_accounts_source_client_uniq
  on closer.accounts (source_client_id) where source_client_id is not null;

-- p = { client_id, enabled, mode, goal, name, owner_email, sender_gmail, booking_link,
--       product: { name, offer_line, facts: [text], not_stated: [text] } }
-- Returns { ok, account_id, created, enabled, send_mode, close_type } or { ok:false, error }.
-- goal comes from the Shorty Harris turn-on dialog: book_meetings (default) -> close_type booked_call.
-- Any other goal is refused (goal_not_supported) until the closer can do it.
-- Rules: like the WhatsApp sales agent, the closer replies by itself when it is sure and hands
-- over to the owner when it is stuck. send_mode follows the client's Shorty Harris setting
-- (auto_safe by default, drafts_only if an admin chose it; full_auto is not used and becomes
-- auto_safe). A new account gets a daily limit of 20 and gmail_via shorty_harris. A refresh never
-- changes limits or force_recipient, and never touches answers the owner gave (closer.qa_answers).
create or replace function closer.sync_sh_account(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'closer', 'public'
as $function$
declare
  v_client text := nullif(trim(p->>'client_id'), '');
  v_enabled boolean := coalesce((p->>'enabled')::boolean, false);
  v_name text := nullif(left(trim(p->>'name'), 200), '');
  v_owner text := nullif(lower(trim(p->>'owner_email')), '');
  v_sender text := nullif(lower(trim(p->>'sender_gmail')), '');
  v_booking text := nullif(trim(p->>'booking_link'), '');
  v_product jsonb := coalesce(p->'product', '{}'::jsonb);
  v_mode text := case when p->>'mode' = 'drafts_only' then 'drafts_only' else 'auto_safe' end;
  v_goal text := coalesce(nullif(trim(p->>'goal'), ''), 'book_meetings');
  v_close text;
  v_id uuid;
  v_created boolean := false;
  v_product_id uuid;
begin
  if v_client is null or v_client !~ '^[0-9a-f-]{36}$' then
    return jsonb_build_object('ok', false, 'error', 'client_id_invalid');
  end if;
  select id into v_id from closer.accounts where source_client_id = v_client;

  -- Switched off: pause an existing account, never create one.
  if not v_enabled then
    if v_id is not null then
      update closer.accounts set enabled = false, sh_synced_at = now() where id = v_id;
    end if;
    return jsonb_build_object('ok', true, 'account_id', v_id, 'created', false, 'enabled', false);
  end if;

  if v_name is null or v_owner is null or v_sender is null then
    return jsonb_build_object('ok', false, 'error', 'profile_incomplete');
  end if;
  if v_booking is null or v_booking !~ '^https?://' then
    return jsonb_build_object('ok', false, 'error', 'booking_link_missing');
  end if;
  v_close := case v_goal when 'book_meetings' then 'booked_call' end;
  if v_close is null then
    return jsonb_build_object('ok', false, 'error', 'goal_not_supported');
  end if;

  if v_id is null then
    insert into closer.accounts (name, owner_email, booking_link, sender_gmail, source_client_id, enabled,
                                 send_mode, daily_send_limit, gmail_via, close_type, sh_synced_at)
    values (v_name, v_owner, v_booking, v_sender, v_client, true, v_mode, 20, 'shorty_harris', v_close, now())
    returning id into v_id;
    v_created := true;
  else
    update closer.accounts
       set name = v_name, owner_email = v_owner, booking_link = v_booking, sender_gmail = v_sender,
           enabled = true, send_mode = v_mode, gmail_via = 'shorty_harris', close_type = v_close, sh_synced_at = now()
     where id = v_id;
  end if;

  -- One product per Shorty Harris account, refreshed from the client's offer and website.
  if nullif(trim(v_product->>'offer_line'), '') is not null then
    select id into v_product_id from closer.products where account_id = v_id order by created_at limit 1;
    if v_product_id is null then
      insert into closer.products (account_id, name, offer_line, facts, not_stated)
      values (v_id, coalesce(nullif(left(trim(v_product->>'name'), 200), ''), v_name),
              left(trim(v_product->>'offer_line'), 500),
              coalesce(v_product->'facts', '[]'::jsonb), coalesce(v_product->'not_stated', '["Prices", "Discounts", "Contracts"]'::jsonb));
    else
      update closer.products
         set name = coalesce(nullif(left(trim(v_product->>'name'), 200), ''), name),
             offer_line = left(trim(v_product->>'offer_line'), 500),
             facts = coalesce(v_product->'facts', facts),
             not_stated = coalesce(v_product->'not_stated', not_stated)
       where id = v_product_id;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'account_id', v_id, 'created', v_created, 'enabled', true, 'send_mode', v_mode, 'close_type', v_close);
end;
$function$;

revoke all on function closer.sync_sh_account(jsonb) from public, anon, authenticated;
grant execute on function closer.sync_sh_account(jsonb) to service_role;
