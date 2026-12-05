alter table public.accounts add column if not exists pricing_url text;
update public.accounts set pricing_url = 'https://acmesolar.example.com/pricing' where id = '4ebfe492-ea84-4a41-8286-504e710a27d3';
