alter table public.accounts
  add column widget_hide_paths text[] not null default array[
    '/admin*','/dashboard*','/login*','/signin*','/signup*','/register*','/auth*','/account*','/settings*','/wp-admin*'
  ],
  add column widget_show_paths text[] not null default '{}'::text[];

comment on column public.accounts.widget_hide_paths is 'Glob-style path patterns (supports * wildcard) where the chat widget must not render, e.g. /admin*. Checked before widget_show_paths.';
comment on column public.accounts.widget_show_paths is 'Glob-style path patterns where the widget is allowed to render. Empty means allowed everywhere except widget_hide_paths.';
