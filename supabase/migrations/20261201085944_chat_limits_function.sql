create or replace function public.chat_limits(p_account_id uuid, p_thread_id uuid)
returns table (month_spend numeric, recent_msgs integer)
language sql
stable
set search_path = ''
as $$
  select
    coalesce((select sum(s.cost_usd) from public.spend_log s
      where s.account_id = p_account_id
        and s.created_at >= date_trunc('month', now())), 0)::numeric as month_spend,
    (select count(*) from public.messages m
      where m.account_id = p_account_id
        and m.thread_id = p_thread_id
        and m.role = 'user'
        and m.created_at >= now() - interval '10 minutes')::integer as recent_msgs;
$$;

revoke execute on function public.chat_limits(uuid, uuid) from public, anon, authenticated;
grant execute on function public.chat_limits(uuid, uuid) to service_role;
