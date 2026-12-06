-- Shared secret between the database trigger and the KB Ingest webhook.
-- The value is random, lives only in Vault, and is never returned: n8n checks it with kb_check_ingest_secret.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'kb_ingest_secret') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
                                'kb_ingest_secret', 'Sent by kb_enqueue_document to the KB Ingest webhook');
  end if;
end $$;

create or replace function public.kb_check_ingest_secret(p_secret text) returns table (ok boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(length(p_secret) > 0 and p_secret = (
    select decrypted_secret from vault.decrypted_secrets where name = 'kb_ingest_secret' limit 1), false);
$$;
revoke all on function public.kb_check_ingest_secret(text) from public, anon, authenticated;
grant execute on function public.kb_check_ingest_secret(text) to service_role;
