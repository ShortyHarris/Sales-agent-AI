-- Extra per-product details the agent can use in chat. Additive only.
alter table public.products
  add column if not exists audience text,
  add column if not exists product_url text,
  add column if not exists availability text not null default 'available',
  add column if not exists faqs jsonb not null default '[]'::jsonb;

alter table public.products
  add constraint products_availability_check
  check (availability in ('available','limited','coming_soon','unavailable'));

alter table public.products
  add constraint products_faqs_is_array check (jsonb_typeof(faqs) = 'array');
