-- Setup helper and product sales playbooks
-- Safe to run more than once. Adds things only; changes and deletes nothing that exists.
-- The helper fills fields that are still empty. It never touches a field the client filled.

-- 1. Sales playbook per product
-- Shape: {"who_for": text, "not_for": text, "selling_points": [text],
--         "objections": [{"objection": text, "answer": text}], "push": text}
alter table public.products
  add column if not exists playbook jsonb not null default '{}'::jsonb;

-- 2. A short record of what the helper filled. Used for the "We filled N fields" notice,
--    to undo a fill, and so a field the client later clears is not filled again.
create table if not exists public.setup_fill_log (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  run_id text,
  target text not null,
  target_id uuid,
  field text not null,
  value jsonb,
  source_urls text[] default '{}',
  created_at timestamptz not null default now()
);

create index if not exists setup_fill_log_account_idx
  on public.setup_fill_log (account_id, created_at desc);

alter table public.setup_fill_log enable row level security;

-- Members can read their own account's log (reuses the accounts table's row level security).
drop policy if exists setup_fill_log_select on public.setup_fill_log;
create policy setup_fill_log_select on public.setup_fill_log
  for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = setup_fill_log.account_id));

-- 3. Called by the setup helper (service role only).
--    Writes each value only if that field is still empty at the moment of writing,
--    and only if the helper has not filled that field before.
--    Segments are added only when the account has none; products only when it has none.
--    Returns {"filled": n, "skipped": n, "by_target": {...}}.
create or replace function public.apply_setup_fill(p_account_id uuid, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  i jsonb;
  v_target text;
  v_field text;
  v_id uuid;
  v_val jsonb;
  v_run text := gen_random_uuid()::text;
  v_n integer;
  v_filled integer := 0;
  v_skipped integer := 0;
  v_by jsonb := '{}'::jsonb;
  v_had_segments boolean;
  v_had_products boolean;
  v_empty text := $e$ in ('null'::jsonb, '""'::jsonb, '[]'::jsonb, '{}'::jsonb) $e$;
  v_account_fields text[] := array['business_phone','business_whatsapp','signup_link','pricing_url','booking_link','sales_goal','contact_channel'];
  v_lead_fields text[] := array['who_we_serve','countries','turn_away'];
  v_product_fields text[] := array['description','price_text','audience','product_url','next_step','faqs','playbook'];
begin
  select exists (select 1 from public.lead_segments where account_id = p_account_id) into v_had_segments;
  select exists (select 1 from public.products where account_id = p_account_id) into v_had_products;

  for i in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_target := i->>'target';
    v_field := i->>'field';
    v_val := i->'value';
    v_id := nullif(i->>'target_id', '')::uuid;
    v_n := 0;
    v_run := coalesce(nullif(i->>'run_id', ''), v_run);

    begin
      -- Skip a field the helper filled before (the client may have cleared it on purpose).
      if v_target in ('account', 'lead_settings', 'product') and exists (
           select 1 from public.setup_fill_log l
            where l.account_id = p_account_id and l.target = v_target and l.field = v_field
              and l.target_id is not distinct from coalesce(v_id, p_account_id)) then
        v_n := 0;

      elsif v_target = 'account' and v_field = any (v_account_fields) then
        execute format(
          'update public.accounts t set %1$I = (jsonb_populate_record(null::public.accounts, jsonb_build_object(%2$L, $1))).%1$I
            where t.id = $2 and (to_jsonb(t)->%2$L is null or to_jsonb(t)->%2$L' || v_empty || ')',
          v_field, v_field) using v_val, p_account_id;
        get diagnostics v_n = row_count;

      elsif v_target = 'lead_settings' and v_field = any (v_lead_fields) then
        if not exists (select 1 from public.lead_settings where account_id = p_account_id) then
          insert into public.lead_settings (account_id) values (p_account_id);
        end if;
        execute format(
          'update public.lead_settings t set %1$I = (jsonb_populate_record(null::public.lead_settings, jsonb_build_object(%2$L, $1))).%1$I
            where t.account_id = $2 and (to_jsonb(t)->%2$L is null or to_jsonb(t)->%2$L' || v_empty || ')',
          v_field, v_field) using v_val, p_account_id;
        get diagnostics v_n = row_count;

      elsif v_target = 'product' and v_field = any (v_product_fields) and v_id is not null then
        execute format(
          'update public.products t set %1$I = (jsonb_populate_record(null::public.products, jsonb_build_object(%2$L, $1))).%1$I
            where t.id = $2 and t.account_id = $3 and (to_jsonb(t)->%2$L is null or to_jsonb(t)->%2$L' || v_empty || ')',
          v_field, v_field) using v_val, v_id, p_account_id;
        get diagnostics v_n = row_count;

      elsif v_target = 'lead_segment' and not v_had_segments then
        if jsonb_typeof(v_val->'min_size') = 'number' then
          v_val := jsonb_set(v_val, '{min_size}', to_jsonb(round((v_val->>'min_size')::numeric)::int));
        end if;
        insert into public.lead_segments (account_id, name, who, good_when, not_a_fit_when, min_size, size_unit, route, exceptions, questions, active, sort)
        select p_account_id, r.name, r.who, r.good_when, r.not_a_fit_when, r.min_size, r.size_unit, coalesce(r.route, 'talk_to_team'),
               r.exceptions, coalesce(r.questions, '{}'), coalesce(r.active, true), coalesce(r.sort, 0)
          from jsonb_populate_record(null::public.lead_segments, v_val) r
          returning id into v_id;
        get diagnostics v_n = row_count;

      elsif v_target = 'new_product' and not v_had_products then
        insert into public.products (account_id, name, description, price_text, audience, product_url, next_step, faqs, playbook, active)
        select p_account_id, r.name, r.description, r.price_text, r.audience, r.product_url, r.next_step,
               coalesce(r.faqs, '[]'::jsonb), coalesce(r.playbook, '{}'::jsonb), true
          from jsonb_populate_record(null::public.products, v_val) r
          returning id into v_id;
        get diagnostics v_n = row_count;
      end if;
    exception when others then
      v_n := 0;  -- a value that does not fit its field is skipped; the rest still go in
    end;

    if v_n > 0 then
      v_filled := v_filled + 1;
      v_by := jsonb_set(v_by, array[v_target], to_jsonb(coalesce((v_by->>v_target)::int, 0) + 1));
      insert into public.setup_fill_log (account_id, run_id, target, target_id, field, value, source_urls)
      values (p_account_id, v_run, v_target, coalesce(v_id, p_account_id), v_field, v_val,
              coalesce(array(select jsonb_array_elements_text(coalesce(i->'source_urls', '[]'::jsonb))), '{}'));
    else
      v_skipped := v_skipped + 1;
    end if;
  end loop;

  return jsonb_build_object('filled', v_filled, 'skipped', v_skipped, 'by_target', v_by, 'run_id', v_run);
end;
$$;

revoke all on function public.apply_setup_fill(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.apply_setup_fill(uuid, jsonb) to service_role;

-- Undo, only if ever needed (not part of this change). For one account's latest run, with ACCOUNT_ID filled in:
--   select run_id, target, target_id, field from public.setup_fill_log
--    where account_id = 'ACCOUNT_ID' order by created_at desc;
--   Then set those fields back to null (or '[]' / '{}' for faqs and playbook),
--   and delete the lead_segments and products rows whose ids the log lists under
--   lead_segment and new_product. Leave the log rows, so the helper does not fill them again.
