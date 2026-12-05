alter table public.accounts
  add column if not exists widget_color text not null default '#111318',
  add column if not exists widget_logo_url text;
update public.accounts set widget_color = '#0F6B4F' where id = '4ebfe492-ea84-4a41-8286-504e710a27d3';
