# Dashboard

The client dashboard: overview, inbox, agent setup and settings. React 18, TypeScript, Vite, Tailwind, shadcn-style components, TanStack Query, Recharts and Supabase.

## Setup

1. Node 20 or newer.
2. `cd dashboard && npm install`
3. Copy `.env.example` to `.env` and fill in:
   - `VITE_SUPABASE_URL`: `https://utwxoyuqlsjaocuakyme.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: the anon or publishable key (Supabase, Project Settings, API keys). Never use the service role key.
   - `VITE_SITE_URL`: the public address of the site. Set it in the hosting build settings too; without it link previews have no image and no sitemap is written.
4. `npm run dev`, then open the printed address.

`npm run build` type-checks and builds into `dist/`. `npm run preview` serves that build.

In Supabase, under Authentication, URL configuration, add the dashboard address to the redirect URLs so email confirmation links return to it.

Hosting needs a single-page app fallback (serve `index.html` for unknown paths). `widget-preview.html` must stay a real file.

## Layout

| Path | Contents |
|---|---|
| `src/features/{auth,overview,inbox,agent,settings}` | Screens and their data hooks |
| `src/components` | Shared UI (`ui/` holds the shadcn-style primitives) |
| `src/lib` | The Supabase client and helpers |
| `src/config/brand.ts` | Placeholder product name and mark |
| `src/types/db.ts` | Database types |
| `public/widget-preview.html` | Blank page that loads the real widget for the Test tab |

Regenerate types with an account that has access to the project:

```
supabase gen types typescript --project-id utwxoyuqlsjaocuakyme > src/types/db.ts
```

The current file was transcribed from the same generator's output and covers the tables plus `create_account`.

## Behaviour worth knowing

- Every query filters by the current account. RLS enforces access.
- The accent color is `accounts.widget_color`. Very light colors fall back to ink for chart lines.
- The Test tab loads the widget inside a frame, because the widget cannot be unloaded from a page. Test chats are real: they are stored and cost money.
- "Check connection" looks for website chat activity. It cannot tell a test chat from a visitor.
- Inbox data also refreshes every 30 seconds, so it works before Realtime is enabled.

## Needs backend

| Item | What happens today |
|---|---|
| Knowledge learning, Try it and the exam run on n8n (`KB Ingest`, `KB Preview`, `KB Exam`) | Live and active. If n8n is down, items stay `Queued` and Try it shows an error. See `n8n/README.md`. |
| Exam grading is keyword based | An answer passes when the agent knew it and every must-mention word appears. Wording that means the same but uses other words fails. |
| Knowledge answers use Gemini | The OpenRouter credential in n8n has no credits, so nothing knowledge-related uses it. |
| `threads` and `messages` are not in the `supabase_realtime` publication | The subscription receives nothing. Polling covers it. |
| Bucket `logos` has no `select` policy on `storage.objects` for members | The first logo upload should work. Replacing it is likely to fail. |
| `account_members` policy only returns your own row, and has no email | Team lists only you. Invites are disabled. |
| `allowed_domains` is not checked by any exported n8n workflow | The value is saved but blocks nothing. |
| The 4 active products limit is only enforced in the dashboard | Direct API calls can exceed it. |
| `create_account` accepts `p_website` but does not store it | The dashboard saves `website_url` in a second request. |
| `accounts_protect_columns` does not protect `paused` | A member can unpause their own account through the API. |
| The `accounts` policy is `for all` | Any member, not only the owner, can edit or delete the account through the API. |
