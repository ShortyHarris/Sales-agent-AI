-- Lead qualification: what a good lead is (per business), a score for every conversation,
-- and a queue of owner alerts. Additive only.

-- 1. Business level answers: who you serve, where, who you turn away, who gets alerted.
create table if not exists public.lead_settings (
  account_id uuid primary key references public.accounts(id) on delete cascade,
  who_we_serve text,
  countries text,
  turn_away text,
  alert_emails text[] not null default '{}',
  alert_tiers text[] not null default '{hot}' check (alert_tiers <@ array['hot','warm','cold']),
  daily_summary boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Kinds of lead a business has (Instay: landlords and students). Each has its own rules and route.
create table if not exists public.lead_segments (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  name text not null,
  who text,
  good_when text,
  not_a_fit_when text,
  min_size integer check (min_size is null or min_size >= 0),
  size_unit text,
  route text not null default 'talk_to_team' check (route in ('talk_to_team','self_serve','not_a_fit')),
  exceptions text,
  questions text[] not null default '{}',
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists lead_segments_account_idx on public.lead_segments (account_id, sort);

-- 3. One score per conversation: fit and intent kept apart, with a reason the owner can read.
create table if not exists public.thread_scores (
  thread_id uuid primary key references public.threads(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  segment_id uuid references public.lead_segments(id) on delete set null,
  fit integer not null check (fit between 0 and 100),
  intent integer not null check (intent between 0 and 100),
  tier text not null check (tier in ('hot','warm','cold')),
  reason text,
  positives text[] not null default '{}',
  negatives text[] not null default '{}',
  route text check (route in ('talk_to_team','self_serve','not_a_fit')),
  page_url text,
  messages_scored integer not null default 0,
  scored_at timestamptz not null default now(),
  owner_label text check (owner_label in ('good','waste')),
  owner_label_at timestamptz
);
create index if not exists thread_scores_account_idx on public.thread_scores (account_id, tier, scored_at desc);

-- 4. Alert queue. Today it feeds the dashboard; an email or WhatsApp sender can read the pending rows later.
create table if not exists public.lead_alerts (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  thread_id uuid not null references public.threads(id) on delete cascade,
  tier text not null check (tier in ('hot','warm','cold')),
  status text not null default 'pending' check (status in ('pending','sent','failed','skipped')),
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (thread_id, tier)
);
create index if not exists lead_alerts_account_idx on public.lead_alerts (account_id, status, created_at desc);

alter table public.lead_settings enable row level security;
alter table public.lead_segments enable row level security;
alter table public.thread_scores enable row level security;
alter table public.lead_alerts enable row level security;

drop policy if exists lead_settings_member on public.lead_settings;
create policy lead_settings_member on public.lead_settings for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
drop policy if exists lead_segments_member on public.lead_segments;
create policy lead_segments_member on public.lead_segments for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
drop policy if exists thread_scores_member on public.thread_scores;
create policy thread_scores_member on public.thread_scores for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());
drop policy if exists lead_alerts_member on public.lead_alerts;
create policy lead_alerts_member on public.lead_alerts for all to authenticated
  using (public.is_member(account_id) or public.is_platform_admin())
  with check (public.is_member(account_id) or public.is_platform_admin());

-- 5. The scoring workflow calls this. It keeps the owner's label, never lowers an alert already raised,
--    and queues one alert per tier the business chose to hear about.
create or replace function public.save_thread_score(
  p_account_id uuid, p_thread_id uuid, p_segment_id uuid, p_fit integer, p_intent integer,
  p_tier text, p_reason text, p_positives text[], p_negatives text[], p_route text,
  p_page_url text, p_messages_scored integer
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_tier text := lower(trim(coalesce(p_tier,'')));
  v_route text := nullif(lower(trim(coalesce(p_route,''))),'');
  v_alert_tiers text[];
begin
  if v_tier not in ('hot','warm','cold') then return 'invalid'; end if;
  if v_route is not null and v_route not in ('talk_to_team','self_serve','not_a_fit') then v_route := null; end if;
  if not exists (select 1 from public.threads where id = p_thread_id and account_id = p_account_id) then return 'invalid'; end if;
  if p_segment_id is not null and not exists (select 1 from public.lead_segments where id = p_segment_id and account_id = p_account_id) then
    p_segment_id := null;
  end if;

  insert into public.thread_scores(thread_id, account_id, segment_id, fit, intent, tier, reason, positives, negatives, route, page_url, messages_scored)
  values (p_thread_id, p_account_id, p_segment_id, greatest(0, least(100, coalesce(p_fit,0))), greatest(0, least(100, coalesce(p_intent,0))),
          v_tier, left(coalesce(p_reason,''), 300), coalesce(p_positives,'{}'), coalesce(p_negatives,'{}'), v_route,
          left(coalesce(p_page_url,''), 500), coalesce(p_messages_scored,0))
  on conflict (thread_id) do update set
    segment_id = excluded.segment_id, fit = excluded.fit, intent = excluded.intent, tier = excluded.tier,
    reason = excluded.reason, positives = excluded.positives, negatives = excluded.negatives, route = excluded.route,
    page_url = coalesce(nullif(excluded.page_url,''), public.thread_scores.page_url),
    messages_scored = excluded.messages_scored, scored_at = now();

  select alert_tiers into v_alert_tiers from public.lead_settings where account_id = p_account_id;
  if coalesce(v_alert_tiers, '{hot}') @> array[v_tier] and v_route is distinct from 'not_a_fit' then
    insert into public.lead_alerts(account_id, thread_id, tier) values (p_account_id, p_thread_id, v_tier)
    on conflict (thread_id, tier) do nothing;
  end if;
  return 'saved';
end $$;
revoke all on function public.save_thread_score(uuid,uuid,uuid,integer,integer,text,text,text[],text[],text,text,integer) from public, anon, authenticated;
grant execute on function public.save_thread_score(uuid,uuid,uuid,integer,integer,text,text,text[],text[],text,text,integer) to service_role;
