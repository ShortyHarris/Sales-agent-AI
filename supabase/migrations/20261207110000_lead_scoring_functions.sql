-- Helpers for the Lead Scoring workflow. Service role only.

-- Conversations that have gone quiet for 90 seconds and have new visitor messages since the last score.
create or replace function public.threads_to_score(p_limit integer default 5)
returns table(thread_id uuid, account_id uuid)
language sql security definer set search_path = '' as $$
  select t.id, t.account_id
  from public.threads t
  join public.accounts a on a.id = t.account_id and not a.paused
  left join public.thread_scores s on s.thread_id = t.id
  cross join lateral (
    select max(m.created_at) filter (where m.role = 'user') as last_user,
           max(m.created_at) filter (where m.role <> 'system') as last_any
    from public.messages m where m.thread_id = t.id
  ) lm
  where lm.last_user is not null
    and lm.last_any < now() - interval '90 seconds'
    and lm.last_user > now() - interval '7 days'
    and (s.thread_id is null or lm.last_user > s.scored_at)
    and (select coalesce(sum(sl.cost_usd), 0) from public.spend_log sl
          where sl.account_id = t.account_id and sl.created_at >= date_trunc('month', now())) < a.monthly_spend_cap_usd
  order by lm.last_user
  limit greatest(1, least(coalesce(p_limit, 5), 20));
$$;

-- Everything the scorer needs to judge one conversation.
create or replace function public.lead_scoring_context(p_thread_id uuid)
returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'account_id', t.account_id,
    'thread_id', t.id,
    'business', a.name,
    'settings', (select to_jsonb(ls) - 'account_id' - 'alert_emails' - 'updated_at' from public.lead_settings ls where ls.account_id = t.account_id),
    'segments', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'who', g.who, 'good_when', g.good_when,
                 'not_a_fit_when', g.not_a_fit_when, 'min_size', g.min_size, 'size_unit', g.size_unit, 'route', g.route, 'exceptions', g.exceptions) order by g.sort)
                 from public.lead_segments g where g.account_id = t.account_id and g.active), '[]'::jsonb),
    'has_email', t.contact_email is not null,
    'has_phone', t.contact_phone is not null,
    'page_context', (select m.content from public.messages m where m.thread_id = t.id and m.model = 'page-nudge' order by m.created_at desc limit 1),
    'page_url', (select k.page_url from public.kb_gaps k where k.thread_id = t.id and k.page_url is not null and k.page_url <> '' order by k.created_at desc limit 1),
    'messages', coalesce((select jsonb_agg(x order by x.created_at) from (
        select m.role, left(m.content, 600) as content, m.created_at from public.messages m
        where m.thread_id = t.id and m.role <> 'system' order by m.created_at desc limit 30) x), '[]'::jsonb),
    'messages_count', (select count(*) from public.messages m where m.thread_id = t.id and m.role = 'user')
  )
  from public.threads t join public.accounts a on a.id = t.account_id
  where t.id = p_thread_id;
$$;

revoke all on function public.threads_to_score(integer) from public, anon, authenticated;
revoke all on function public.lead_scoring_context(uuid) from public, anon, authenticated;
grant execute on function public.threads_to_score(integer) to service_role;
grant execute on function public.lead_scoring_context(uuid) to service_role;
