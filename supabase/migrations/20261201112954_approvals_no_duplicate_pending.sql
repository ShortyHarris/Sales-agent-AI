create or replace function public.approvals_skip_duplicate()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.thread_id is not null and new.status = 'pending' and new.kind <> 'lead' and exists (
    select 1 from public.approvals a
    where a.thread_id = new.thread_id and a.kind = new.kind and a.status = 'pending') then
    return null;
  end if;
  return new;
end $$;
drop trigger if exists approvals_skip_duplicate on public.approvals;
create trigger approvals_skip_duplicate before insert on public.approvals
for each row execute function public.approvals_skip_duplicate();
