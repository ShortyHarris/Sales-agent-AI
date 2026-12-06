-- When every page of a website has settled, say so in the activity feed.
create or replace function public.kb_aggregate_parent() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_open int; v_chunks int; v_failed int; v_parent record; v_done int;
begin
  if new.parent_id is null or new.status in ('pending','reading','learning') then return new; end if;
  select count(*) filter (where status in ('pending','reading','learning')),
         coalesce(sum(chunk_count),0), count(*) filter (where status = 'failed'), count(*)
    into v_open, v_chunks, v_failed, v_done
    from public.documents where parent_id = new.parent_id;
  if v_open = 0 then
    update public.documents set status = 'indexed', chunk_count = v_chunks, last_synced_at = now(),
      error = case when v_failed > 0 then v_failed || ' page(s) could not be read' else null end
     where id = new.parent_id and status in ('learning','reading','indexed')
     returning id, account_id, title into v_parent;
    if v_parent.id is not null then
      insert into public.kb_activity (account_id, document_id, kind, message)
      values (v_parent.account_id, v_parent.id, 'learned',
              'Learned ' || v_chunks || ' facts from ' || v_parent.title);
    end if;
  end if;
  return new;
end $$;
