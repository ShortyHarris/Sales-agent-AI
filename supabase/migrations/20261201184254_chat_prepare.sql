create or replace function public.chat_prepare(
  p_account_id uuid, p_external_id text, p_email text default null,
  p_is_open boolean default false, p_message text default null, p_nudge text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t record;
  v_nudge text := nullif(trim(coalesce(p_nudge, '')), '');
  v_msg text := nullif(trim(coalesce(p_message, '')), '');
  v_last text;
  v_spend numeric; v_recent int; v_hist jsonb;
begin
  insert into public.threads as th (account_id, channel, external_id, contact_email)
  values (p_account_id, 'chat_widget', p_external_id, nullif(p_email, ''))
  on conflict (account_id, channel, external_id) where external_id is not null
  do update set contact_email = coalesce(excluded.contact_email, th.contact_email), updated_at = now()
  returning th.id, th.status, th.contact_email, th.contact_name, th.contact_phone into t;

  -- the page bubble the visitor answered (saved once, just before their message)
  if v_nudge is not null then
    select m.content into v_last from public.messages m
      where m.thread_id = t.id order by m.created_at desc limit 1;
    if v_last is distinct from v_nudge then
      insert into public.messages (account_id, thread_id, role, content, model, created_at)
      values (p_account_id, t.id, 'agent', left(v_nudge, 500), 'page-nudge', clock_timestamp() - interval '1 millisecond');
    end if;
  end if;

  if p_is_open then
    -- plain open (no bubble): one note so the agent can greet; skip if the last line is already that note
    if v_nudge is null then
      select m.role into v_last from public.messages m
        where m.thread_id = t.id order by m.created_at desc limit 1;
      if v_last is distinct from 'system' then
        insert into public.messages (account_id, thread_id, role, content, created_at)
        values (p_account_id, t.id, 'system', '(The visitor just opened the chat and has not typed anything yet.)', clock_timestamp());
      end if;
    end if;
  elsif v_msg is not null then
    insert into public.messages (account_id, thread_id, role, content, created_at)
    values (p_account_id, t.id, 'user', left(v_msg, 2000), clock_timestamp());
  end if;

  select coalesce(sum(s.cost_usd), 0) into v_spend from public.spend_log s
    where s.account_id = p_account_id and s.created_at >= date_trunc('month', now());
  select count(*) into v_recent from public.messages m
    where m.thread_id = t.id and m.role = 'user' and m.created_at >= now() - interval '10 minutes';
  select coalesce(jsonb_agg(jsonb_build_object('role', h.role, 'content', h.content) order by h.created_at), '[]'::jsonb)
    into v_hist from (select m.role, m.content, m.created_at from public.messages m
      where m.thread_id = t.id order by m.created_at desc limit 12) h;

  return jsonb_build_object('id', t.id, 'status', t.status, 'contact_email', t.contact_email,
    'contact_name', t.contact_name, 'contact_phone', t.contact_phone,
    'month_spend', v_spend, 'recent_msgs', v_recent, 'history', v_hist);
end $$;
revoke all on function public.chat_prepare(uuid, text, text, boolean, text, text) from public, anon, authenticated;
