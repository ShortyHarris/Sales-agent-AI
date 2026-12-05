# Sales Agent AI

AI sales agent: an embeddable chat widget for inbound and Shorty Harris for outbound email.

## What lives where

| Folder | What it is | Where it runs |
|---|---|---|
| `supabase/migrations/` | Database schema, RLS and functions (Supabase project `utwxoyuqlsjaocuakyme`) | Supabase |
| `n8n/` | Exported n8n workflows (widget script, inbound chat, page nudge, agent tools, KB) | n8n at `agent.shortyharris.com` |
| `widget/` | Notes on the embeddable widget. Its source lives in the `Widget Script` n8n workflow | Served from `https://agent.shortyharris.com/webhook/widget?key=WIDGET_KEY` |
| `dashboard/` | Client dashboard (React + Vite + Supabase) | Local / hosting TBD |

The live system runs on Supabase and n8n. This repo holds a versioned copy of both, plus the dashboard source.

## Install the widget on a site

```html
<script src="https://agent.shortyharris.com/webhook/widget?key=WIDGET_KEY" async></script>
```

Optional: `data-delay="4"` (seconds before the page nudge). Add `<meta name="sa-widget" content="off">` to a page to hide the widget there. JS API: `window.SalesAgent.open() / close() / reset() / hide() / show()`.

## Rules

- Never commit secrets: `.env`, Supabase service keys, OpenRouter keys, n8n credentials.
- Schema changes: add a new file to `supabase/migrations/` named `<timestamp>_<name>.sql`, matching what was applied.
- n8n changes: re-export the workflow JSON into `n8n/` after editing it in n8n.
