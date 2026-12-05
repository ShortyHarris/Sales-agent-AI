alter table public.accounts add column if not exists contact_channel text not null default 'whatsapp';
alter table public.accounts drop constraint if exists accounts_contact_channel_check;
alter table public.accounts add constraint accounts_contact_channel_check check (contact_channel in ('whatsapp','phone','email'));
