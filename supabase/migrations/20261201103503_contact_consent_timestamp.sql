alter table public.threads add column if not exists contact_consent_at timestamptz;

create or replace function public.save_lead(
  p_account_id uuid, p_thread_id uuid, p_name text, p_email text, p_phone text, p_preferred text, p_note text,
  p_score text default null, p_needs text default null, p_location text default null, p_timeline text default null, p_wants_rep boolean default false
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := nullif(lower(trim(coalesce(p_email,''))),'');
  v_phone text := nullif(regexp_replace(coalesce(p_phone,''), '[^0-9+]', '', 'g'),'');
  v_pref text := nullif(lower(trim(coalesce(p_preferred,''))),'');
  v_score text := nullif(lower(trim(coalesce(p_score,''))),'');
  v_name text := nullif(trim(coalesce(p_name,'')),'');
  v_payload jsonb;
  v_existing uuid;
begin
  if v_email is not null and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then v_email := null; end if;
  if v_phone is not null and length(regexp_replace(v_phone,'[^0-9]','','g')) not between 9 and 15 then v_phone := null; end if;
  if v_pref is not null and v_pref not in ('call','whatsapp','email') then v_pref := null; end if;
  if v_score is not null and v_score not in ('hot','warm','cold') then v_score := null; end if;

  -- name only (no contact yet): just remember the name on the thread
  if v_email is null and v_phone is null then
    if v_name is not null then
      update public.threads set contact_name = v_name, updated_at = now() where id = p_thread_id and account_id = p_account_id;
      if found then return 'name_saved'; end if;
    end if;
    return 'invalid';
  end if;

  update public.threads set
    contact_email = coalesce(v_email, contact_email),
    contact_phone = coalesce(v_phone, contact_phone),
    contact_name = coalesce(v_name, contact_name),
    preferred_contact = coalesce(v_pref, preferred_contact),
    contact_consent_at = coalesce(contact_consent_at, now()),
    updated_at = now()
  where id = p_thread_id and account_id = p_account_id;
  if not found then return 'invalid'; end if;

  select coalesce(v_name, contact_name) into v_name from public.threads where id = p_thread_id;

  v_payload := jsonb_strip_nulls(jsonb_build_object(
    'name', v_name, 'email', v_email, 'phone', v_phone, 'preferred', v_pref,
    'note', nullif(left(coalesce(p_note,''),500),''), 'score', v_score,
    'needs', nullif(left(coalesce(p_needs,''),300),''), 'location', nullif(left(coalesce(p_location,''),120),''),
    'timeline', nullif(left(coalesce(p_timeline,''),120),''), 'wants_rep', case when p_wants_rep then true else null end,
    'consent_at', now()));

  select id into v_existing from public.approvals
   where account_id = p_account_id and thread_id = p_thread_id and kind = 'lead' and status = 'pending' limit 1;
  if v_existing is null then
    insert into public.approvals(account_id, thread_id, kind, payload, status) values (p_account_id, p_thread_id, 'lead', v_payload, 'pending');
  else
    update public.approvals set payload = payload || (v_payload - 'consent_at') where id = v_existing;
  end if;
  return 'saved';
end $$;
revoke all on function public.save_lead(uuid,uuid,text,text,text,text,text,text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.save_lead(uuid,uuid,text,text,text,text,text,text,text,text,text,boolean) to service_role;
