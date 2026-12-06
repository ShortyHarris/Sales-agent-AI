-- Weekly refresh: called once a day by the n8n "KB Refresh" schedule.
-- Re-queues single pages and website/sitemap items set to refresh weekly that were last read 7+ days ago.
-- A website item re-checks its existing pages and adds new ones without asking for review again.
create or replace function public.kb_queue_refresh(p_limit int default 200) returns table (queued int)
language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  with due as (
    select id from public.documents
     where parent_id is null
       and refresh_interval = 'weekly'
       and source_type in ('url', 'crawl', 'sitemap')
       and status in ('indexed', 'failed')
       and coalesce(last_synced_at, updated_at, created_at) < now() - interval '7 days'
     order by coalesce(last_synced_at, created_at)
     limit greatest(1, least(coalesce(p_limit, 200), 1000)))
  update public.documents d set status = 'pending', error = null
    from due where d.id = due.id;
  get diagnostics v = row_count;
  return query select v;
end $$;
revoke all on function public.kb_queue_refresh(int) from public, anon, authenticated;
grant execute on function public.kb_queue_refresh(int) to service_role;
