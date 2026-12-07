-- Which products a visitor asked about, picked by the Lead Scoring workflow. Additive only.

alter table public.thread_scores
  add column if not exists product_ids uuid[] not null default '{}';

-- Saved after save_thread_score. Keeps only active products of the same account, at most 4.
create or replace function public.save_thread_products(p_account_id uuid, p_thread_id uuid, p_product_ids uuid[])
returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.thread_scores s
  set product_ids = coalesce((
    select array_agg(p.id order by array_position(p_product_ids, p.id))
    from public.products p
    where p.account_id = p_account_id and p.id = any(coalesce(p_product_ids, '{}'))
  ), '{}')
  where s.thread_id = p_thread_id and s.account_id = p_account_id;
  return case when found then 'saved' else 'invalid' end;
end $$;

revoke all on function public.save_thread_products(uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.save_thread_products(uuid, uuid, uuid[]) to service_role;

-- Same as before, plus the active products so the scorer can tell which one the visitor wants.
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
    'products', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'price', p.price_text, 'audience', p.audience,
                 'availability', p.availability) order by p.created_at)
                 from public.products p where p.account_id = t.account_id and p.active), '[]'::jsonb),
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
