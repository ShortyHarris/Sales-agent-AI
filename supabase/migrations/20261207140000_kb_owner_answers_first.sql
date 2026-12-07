-- Owner-written knowledge (Q&A, notes, CSV, templates) outranks website pages, and every passage says which kind it is.
-- Website pages can hold one state of a toggle (for example annual prices shown per month), so when the two disagree
-- the business's own answer wins. Same signature and columns as before.
create or replace function public.match_kb_chunks(p_account uuid, p_embedding extensions.vector, p_query text, p_product uuid default null::uuid, p_limit integer default 6)
returns table(content text, document_id uuid, title text, source_url text, linkable boolean, product_id uuid, score double precision)
language sql stable security definer set search_path to 'public' as $function$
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
  select case when d.source_type in ('qa','text','csv','template')
              then '[Written by the business. If a website page says something different, use this.]' || chr(10) || c.content
              else '[From a website page. If the business''s own written answer says something different, use that instead.]' || chr(10) || c.content
         end,
         c.document_id, d.title, d.source_url, d.linkable, c.product_id,
         (f.rrf * case when p_product is not null and c.product_id = p_product then 1.3
                       when p_product is not null and c.product_id is null then 1.15
                       else 1.0 end
                * case when d.source_type in ('qa','text','csv','template') then 1.25 else 1.0 end)::double precision score
    from fused f join public.kb_chunks c on c.id = f.id join public.documents d on d.id = c.document_id
   order by score desc limit least(coalesce(p_limit, 6), 20);
$function$;
