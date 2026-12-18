# Closer: Shorty Harris hand-off (all clients with the Sales agent switch on)

Two n8n workflows and one database change let every Shorty Harris client with the **Sales agent**
switch on hand its hot leads to the closer. Nothing here is live: the workflows are kept as
Workflow SDK code and the migration is not applied.

| File | Runs on | Does |
| --- | --- | --- |
| `sh-handoff-poller-v2.workflow.js` | Shorty Harris n8n | Every 2 min, **reads only**: clients whose switch was ever on, their active email style, customer profile, website info, Gmail connection and new hot leads. Sends one hand-off per client. |
| `closer-7-sh-handoff.workflow.js` | Sales agent n8n | Webhook `closer-sh-handoff`: creates or refreshes the client's closer account (`closer.sync_sh_account`), then forwards new leads to `closer-intake` with that account's own id and secret. |
| `sh-handoff-build.js` | (shared) | The tested logic of the poller's Code node. `node --test n8n/closer/` runs its tests. |
| `build-workflows.mjs` | (dev) | Regenerates both `.workflow.js` files from the shared code. |
| `../../supabase/migrations/20261218190000_closer_accounts_from_shorty_harris.sql` | Sales agent Supabase | `gmail_via`, one account per client, `closer.sync_sh_account(jsonb)`. |

## Safety built in

- **Per-client switch.** A client is "on" only with the switch on and an active Gmail connection.
  Off, or Gmail gone: the closer account is paused (`enabled = false`), never created.
- **Old leads ignored.** Only hot leads created after the switch went on are handed off.
- **No cross-client mixing.** Each lead goes to the account found by the client's id; the account
  id and intake secret come from the closer database, never from the request.
- **Drafts only.** New accounts start `drafts_only`, 20 sends a day; a refresh never changes the
  send mode, limits or forced recipient, and never touches owner answers.
- **No wrong mailbox.** `CLIENT_GMAIL_READY = false` in Closer 7: until Closer 1, 3, 4 and 5 use
  Shorty Harris' `gmail-client` for `gmail_via = 'shorty_harris'` accounts, Closer 7 syncs accounts
  but forwards no lead, so nothing can be drafted in the demo mailbox.
- **One shared secret** between the two n8n instances, as a Header Auth credential, never in code.

## Release order (each step needs a yes)

1. Shorty Harris: apply `sales_agent_switch` migration; deploy `gmail-client` with `CLOSER_SECRET`.
2. Sales agent Supabase: apply `20261218190000_closer_accounts_from_shorty_harris.sql`.
3. Both n8n: create a Header Auth credential "Closer hand-off secret" (header `x-handoff-secret`,
   same long random value) and put its id in place of `SET_ME`.
4. Import both workflows unpublished; run the poller once by hand with one switched-on test client.
5. Next slice: Closer 1, 3, 4, 5 call `gmail-client` (`sa_get_thread`, `sa_create_draft`,
   `sa_get_draft`) for `gmail_via = 'shorty_harris'` accounts; then set `CLIENT_GMAIL_READY = true`.
6. Unpublish the TUTEL-only poller (`igD1Q5Hss6Rr6VuG`), publish v2 and Closer 7.
