# Widget

The widget is generated per request by the n8n workflow `Widget Script` (`n8n/Widget Script.json`):

1. **Widget Request**: GET `/webhook/widget?key=WIDGET_KEY`
2. **Get Account**: reads `id, name, paused, widget_color, widget_logo_url, widget_hide_paths, widget_show_paths` from `accounts`
3. **Build Script**: injects the config into the minified widget template (`__SA_CONFIG__`)
4. **Patch Page Detection**: adds h1-based page detection and route polling (all or nothing: if the template changed, it serves the original)
5. **Send Script**: returns `application/javascript`, no-cache

Config passed to the widget: `ok, key, name, color, logo_url, privacy_url, base, hide_paths, show_paths`.

Visibility: `<meta name="sa-widget">` first, then `hide_paths`, then `show_paths` (empty = allowed everywhere). `window.SalesAgent.hide()/show()` override both. Hidden means `display:none`, so the conversation is kept.
