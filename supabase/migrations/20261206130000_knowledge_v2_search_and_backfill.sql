-- 1. Search keeps using an item's last good facts while it is being re-learned, or if a re-learn fails
--    (for example a page that is briefly down during the weekly refresh). Facts only exist for items
--    that were learned successfully at least once, and are deleted with the item.
-- 2. Keyword matching uses OR between words, so a full question still finds passages that share some words.
-- 3. Items learned before Knowledge v2 kept their text only in kb_chunks. Copy it back so Re-learn works.

create or replace function public.match_kb_chunks(
  p_account uuid, p_embedding extensions.vector(1536), p_query text,
  p_product uuid default null, p_limit int default 6)
returns table (content text, document_id uuid, title text, source_url text, linkable boolean,
               product_id uuid, score double precision)
language sql stable security definer set search_path = public as $$
  with q as (
    select websearch_to_tsquery('english',
             regexp_replace(trim(regexp_replace(coalesce(p_query, ''), '[^[:alnum:][:space:]]', ' ', 'g')), '\s+', ' or ', 'g')) tsq),
  sem as (
    select c.id, row_number() over (order by c.embedding operator(extensions.<=>) p_embedding) rk
      from public.kb_chunks c join public.documents d on d.id = c.document_id
     where c.account_id = p_account and d.status <> 'awaiting_review'
     order by c.embedding operator(extensions.<=>) p_embedding limit 20),
  kw as (
    select c.id, row_number() over (order by ts_rank(c.fts, q.tsq) desc) rk
      from q, public.kb_chunks c join public.documents d on d.id = c.document_id
     where c.account_id = p_account and d.status <> 'awaiting_review'
       and c.fts @@ q.tsq
     order by ts_rank(c.fts, q.tsq) desc limit 20),
  fused as (
    select id, sum(1.0 / (60 + rk)) rrf from (
      select id, rk from sem union all select id, rk from kw) u group by id)
  select c.content, c.document_id, d.title, d.source_url, d.linkable, c.product_id,
         (f.rrf * case when p_product is not null and c.product_id = p_product then 1.3
                       when p_product is not null and c.product_id is null then 1.15
                       else 1.0 end)::double precision score
    from fused f join public.kb_chunks c on c.id = f.id join public.documents d on d.id = c.document_id
   order by score desc limit least(coalesce(p_limit, 6), 20);
$$;
revoke all on function public.match_kb_chunks(uuid, extensions.vector, text, uuid, int) from public, anon, authenticated;
grant execute on function public.match_kb_chunks(uuid, extensions.vector, text, uuid, int) to service_role;

update public.documents d
   set content = s.body
  from (select document_id, string_agg(content, E'\n\n' order by chunk_index, created_at, id) body
          from public.kb_chunks group by document_id) s
 where s.document_id = d.id
   and d.content is null
   and d.source_type in ('text', 'qa', 'template', 'gap', 'inbox_reply', 'csv');
