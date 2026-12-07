-- A topic the owner already settled by teaching an answer is not flagged again against the same sources.
create or replace function public.save_kb_conflicts(p_account_id uuid, p_document_id uuid, p_items jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_doc public.documents%rowtype;
  v_other public.documents%rowtype;
  v_item jsonb;
  v_topic text;
  v_count integer := 0;
begin
  select * into v_doc from public.documents where id = p_document_id and account_id = p_account_id;
  if not found then return 0; end if;
  for v_item in select * from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) loop
    v_topic := left(trim(coalesce(v_item->>'topic', '')), 300);
    if v_topic = '' or coalesce(v_item->>'other_document_id', '') !~ '^[0-9a-f-]{36}$' then continue; end if;
    select * into v_other from public.documents
     where id = (v_item->>'other_document_id')::uuid and account_id = p_account_id and id <> p_document_id;
    if not found then continue; end if;
    if exists (select 1 from public.kb_gaps g
                where g.account_id = p_account_id and g.source = 'conflict' and g.status = 'open'
                  and ((g.document_id = v_doc.id and g.conflict_document_id = v_other.id)
                    or (g.document_id = v_other.id and g.conflict_document_id = v_doc.id))
                  and extensions.similarity(g.question, v_topic) > 0.35) then continue; end if;
    -- Already settled: the owner taught an answer for this topic (teaching points document_id at the new answer).
    if exists (select 1 from public.kb_gaps g
                where g.account_id = p_account_id and g.source = 'conflict' and g.status = 'answered'
                  and g.document_id in (v_doc.id, v_other.id)
                  and extensions.similarity(g.question, v_topic) > 0.35) then continue; end if;
    insert into public.kb_gaps(account_id, question, source, document_id, conflict_document_id, product_id, conflict_detail)
    values (p_account_id, v_topic, 'conflict', v_doc.id, v_other.id, coalesce(v_doc.product_id, v_other.product_id),
            jsonb_build_object(
              'this_says', left(coalesce(v_item->>'this_says', ''), 400),
              'other_says', left(coalesce(v_item->>'other_says', ''), 400),
              'this_title', v_doc.title, 'other_title', v_other.title,
              'this_website', public.kb_is_website(v_doc.source_type), 'other_website', public.kb_is_website(v_other.source_type),
              'this_url', v_doc.source_url, 'other_url', v_other.source_url));
    v_count := v_count + 1;
    exit when v_count >= 5;
  end loop;
  update public.documents set conflicts_checked_at = now() where id = p_document_id;
  return v_count;
end $$;

