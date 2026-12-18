-- Checks for closer.sync_sh_account on a scratch database (not the live project).
-- Setup: closer.accounts and closer.products as on 2026-12-18, then the migration, then this file.
-- Each line prints a label and t (statements are separate so each sees the previous one's writes).
\set c '40d3f053-dc07-49d6-a3c7-3ecba00f7c88'
select 'demo untouched', gmail_via='demo_mailbox' and send_mode='auto_safe' from closer.accounts where name='Northfield Bookkeeping';
select 'off, no account -> nothing', closer.sync_sh_account(jsonb_build_object('client_id', :'c', 'enabled', false))->>'account_id' is null, (select count(*) from closer.accounts)=1;
select 'bad id', closer.sync_sh_account('{"client_id":"x","enabled":true}')->>'error' = 'client_id_invalid';
select 'no booking link', closer.sync_sh_account(jsonb_build_object('client_id', :'c','enabled',true,'name','TUTEL','owner_email','m@tutel.cz','sender_gmail','m@tutel.cz','booking_link',''))->>'error'='booking_link_missing';
select 'create', (r->>'created')::bool and (r->>'enabled')::bool from (select closer.sync_sh_account(jsonb_build_object('client_id', :'c','enabled',true,'name','TUTEL s.r.o.','owner_email','M@Tutel.cz','sender_gmail','m@tutel.cz','booking_link','https://cal.com/tutel/15','product',jsonb_build_object('name','Office fit-out','offer_line','Office fit-outs in 6 weeks','facts',jsonb_build_array('Prague and Brno','Design included')))) r) x;
select 'new account defaults', send_mode='auto_safe' and daily_send_limit=20 and gmail_via='shorty_harris' and force_recipient is null and owner_email='m@tutel.cz' and enabled from closer.accounts where source_client_id=:'c';
select 'one product', count(*)=1 and min(offer_line)='Office fit-outs in 6 weeks' and min(not_stated::text) like '%Discounts%' from closer.products p join closer.accounts a on a.id=p.account_id where a.source_client_id=:'c';
update closer.accounts set daily_send_limit=5 where source_client_id=:'c';
select 'refresh keeps admin settings, no duplicate', (r->>'created')::bool = false from (select closer.sync_sh_account(jsonb_build_object('client_id', :'c','enabled',true,'mode','drafts_only','name','TUTEL','owner_email','m@tutel.cz','sender_gmail','m@tutel.cz','booking_link','https://cal.com/tutel/30','product',jsonb_build_object('offer_line','New offer'))) r) x;
select 'kept limit, mode follows Shorty Harris', send_mode='drafts_only' and daily_send_limit=5 and booking_link='https://cal.com/tutel/30' and (select count(*) from closer.accounts where source_client_id=:'c')=1 and (select offer_line from closer.products p where p.account_id=a.id)='New offer' from closer.accounts a where source_client_id=:'c';
select 'switch off pauses', closer.sync_sh_account(jsonb_build_object('client_id', :'c','enabled',false))->>'enabled'='false';
select 'paused in the table', not enabled from closer.accounts where source_client_id=:'c';
select 'other client separate', (closer.sync_sh_account(jsonb_build_object('client_id','11111111-1111-1111-1111-111111111111','enabled',true,'name','B','owner_email','b@b.cz','sender_gmail','b@b.cz','booking_link','https://b.cz/book'))->>'created')::bool;
select 'three accounts, first still paused', (select count(*) from closer.accounts)=3 and (select not enabled from closer.accounts where source_client_id=:'c');
select 'full_auto becomes auto_safe', closer.sync_sh_account(jsonb_build_object('client_id','11111111-1111-1111-1111-111111111111','enabled',true,'mode','full_auto','name','B','owner_email','b@b.cz','sender_gmail','b@b.cz','booking_link','https://b.cz/book'))->>'send_mode'='auto_safe';
select 'anon cannot call', not has_function_privilege('anon','closer.sync_sh_account(jsonb)','execute') and not has_function_privilege('authenticated','closer.sync_sh_account(jsonb)','execute');
select 'close type booked call', close_type='booked_call' from closer.accounts where source_client_id=:'c';
select 'unknown goal refused', closer.sync_sh_account(jsonb_build_object('client_id','11111111-1111-1111-1111-111111111111','enabled',true,'goal','take_payments','name','B','owner_email','b@b.cz','sender_gmail','b@b.cz','booking_link','https://b.cz/book'))->>'error'='goal_not_supported';
