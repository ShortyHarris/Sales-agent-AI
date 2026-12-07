# Outbound build plan (Sales Agent AI × Shorty Harris)

Status: agreed plan, not started. Start with Phase 0.
Written: 2026-12-07.

## How to resume

Open a new session on this repo and say: "Read `docs/outbound-plan.md` and start Phase 0."
The session needs both Supabase projects connected (see "Systems" below) and both n8n MCP servers.

## The goal in one paragraph

A business signs up on our platform and gets outbound email without ever seeing Shorty Harris.
We create the campaigns for them from what we already know about the business (website, products,
who they serve, countries). Shorty Harris finds prospects, researches them and writes the emails.
We check every email against the business's own knowledge base and tone before the client sees it.
The client approves (or edits, or rejects) and only approved emails send. Replies and hot leads
land in the same inbox and lead list as the website chat, with one score.

## Decisions already made

1. **Separate systems, read across.** Shorty Harris keeps its own Supabase and workflows. We do not merge databases.
2. **No Shorty Harris login for our clients.** Our signup provisions a Shorty Harris `clients` row in the background. No `profiles` / auth user is created there.
3. **All access goes through n8n.** The browser never talks to Shorty Harris. Shorty Harris RLS uses `current_client_id()` from its own logins, so our users cannot read it directly anyway.
4. **We create campaigns; the client approves them.** The client never has to build a campaign.
5. **Human approval is required for every email.** Approval unit = one prospect's whole sequence (initial + 3 follow-ups), plus "approve all checked" per campaign.
6. **The client connects their own mailbox** (Gmail / Workspace). No sending from our own domain at launch. Suggest (not require) a secondary domain for cold outreach.
7. **Pricing is a partner/wholesale arrangement.** Our clients are flagged as partner clients in Shorty Harris; per-hot-lead credit deduction is off for them. Our plans include a monthly prospect allowance. Prices are placeholders in one table until the Shorty Harris owners agree real numbers.
8. **Shorty Harris live workflows are not rewritten.** We add new workflows. The only live ones we may touch are WF6 (credits) and WF2 (tone in the brief), and only with the owners' OK.
9. **Test on a sandbox client first** (`clients.is_sandbox` already exists in Shorty Harris).

## Systems

| System | What | Where |
|---|---|---|
| Our Supabase | `utwxoyuqlsjaocuakyme` ("Sales agent AI") | accounts, threads, leads, KB, products |
| Shorty Harris Supabase | `lxoeotyibsalbxgbjfxo` ("ShortyHarris's Project") | clients, campaigns, prospects, messages, replies, hot_leads |
| Our n8n | `agent.shortyharris.com` (MCP: Sales_agent_N8N) | inbound chat, KB, lead scoring |
| Shorty Harris n8n | MCP: self_host_shortyharris | WF0–WF28 outbound engine |
| Dashboard | `dashboard/` (React + Vite) | routes in `dashboard/src/App.tsx` |

## What already exists

### Our side (ready to use)
- `accounts.shorty_harris_account_ref` (text, empty): the link to a Shorty Harris `clients.id`.
- `threads.channel` already allows `email`; `thread_scores` (fit/intent/tier) works for any thread.
- `suppression` (per-account unsubscribe list, unused so far).
- `spend_log.kind` already allows `shorty_harris`; `accounts.monthly_spend_cap_usd` exists.
- `lead_settings` (who_we_serve, countries, turn_away, alert emails/tiers) and `lead_segments`.
- `approvals` exists but is for refunds/discounts/etc. Do **not** copy outbound emails into it.
- No edge functions; server logic lives in n8n.
- Settings → Channels card for "Email outbound" says "Run by a partner. Nothing to manage here yet." (`dashboard/src/features/settings/ChannelsSection.tsx`).

### Shorty Harris side (key tables)
- `clients`: status `draft | active | paused | churned`; `is_sandbox`, `monthly_prospect_limit`, `max_campaigns`, `postal_address`, `privacy_url`, `country`, `send_timezone`, `allow_generic_mailboxes`, `auto_approve_campaigns`.
- `campaigns`: status `pending_review | draft | scheduled | active | paused | completed | archived`; `search_queries`, `target_locations`, `target_areas`, `language`, `country`, `icp`, `sequence`, `upfront_sequence`, `origin`, `rewrites_used`, `service_id`.
- `prospects`: `pipeline_status` `new | message_pending | generating | generation_failed | contacted | replied | hot_lead | won | lost | called | bounced`; `enrichment` (research), `sequence_paused`, `followups_stopped`, `client_note`.
- `messages`: `approval_status` `pending | approved | rejected | edited`; `send_status` `not_sent | queued | scheduled | sent | failed | blocked_dnc | blocked_hot_lead`; `message_type` `initial | follow_up_d3 | follow_up_d7 | follow_up_d14`; `angle`, `observation`, `observation_source_url`, `reject_reason`, open tracking.
- `replies`: `intent` `interested | question | resend_request | referred | maybe | not_interested | stop | wrong_person | out_of_office | automated | auto_reply | bounced | uncertain | existing_conversation`.
- `hot_leads`: status `new | viewed | contacted | won | lost`; `ai_summary`, `suggested_action`, `credit_deducted`.
- `do_not_contact`, `client_icp`, `client_website_enrichment`, `client_services`, `ab_tests/variants/metrics`, `credit_transactions`, `billing_profiles`.
- `client_email_credentials`: Gmail OAuth refresh tokens. **Never expose.**
- View `sendable_messages`: the sending gate. Sends only if approved + not_sent, client active, unsubscribe page healthy, prospect not replied/hot/won/lost/called/bounced, sequence not paused, campaign not paused/draft, not on do-not-contact, EU/generic/freemail rules, country holds, and follow-up timing after the previous email.
- View `weekly_client_summary`: sent, contacted, opened, replies, positive replies, unsubscribes, waiting approval. Reuse for the overview.

### Shorty Harris workflows we reuse
WF0/0a/0b/0c discovery (Google Maps via Apify), WF1 import, WF9 website enrichment, WF22 research (+ WF25/26 batch/retry), "TEST - Prospect Research v2" (candidate to promote), WF2 email generation, WF19 upfront sequence writer, WF2.5 approval trigger, WF3/3a send, WF4 intent classification, WF5 follow-ups, WF6 hot lead router (deducts credits), WF11 open tracker, WF17/20/21 safety checks, WF28 weekly summary, WF8 error handler.

## Phases

### Phase 0: Confirm the unknowns (read-only, ~half a day)
- [ ] **Gmail permission:** how `client_email_credentials` works today (OAuth app verified for the `gmail.send` restricted scope, or app passwords?). If not verified, the mailbox step needs a different design. Biggest risk in the plan.
- [ ] **WF2:** how the writing prompt takes the client brief, and where tone / "never say" can go in.
- [ ] **WF6:** how hot leads deduct credits, and what happens at zero credits (blocked? lost?).
- [ ] **WF19:** confirm the sequence writer produces all 4 emails together (for whole-sequence approval).
- [ ] **WF2.5:** what happens when `approval_status` changes, so our approve action triggers the same path.
- [ ] **Costs:** real cost per prospect and per hot lead (Apify, Gemini, sending) from usage tables, to set plan prices.
- [ ] **Shorty Harris onboarding wizard** (`wizard_sessions`, `client_icp`): what it already generates for campaigns, to reuse in Phase 3.
- Output: `docs/outbound-phase0-findings.md` with decisions on tone injection, credits and mailbox.

### Phase 1: Link and provision

**Our database (new migration in `supabase/migrations/`):**
- `outbound_plans`: `id`, `name`, `prospects_per_month`, `max_campaigns`, `price_usd` (placeholder: Starter 300 / Growth 1,000 / Scale 3,000).
- `accounts` add: `outbound_plan_id`, `outbound_status` (`not_set_up | setting_up | active | paused`), `email_tone`, `never_say text[]`, `postal_address`, `privacy_url`, `country`.
- `outbound_events`: audit log of approve / edit / reject / campaign decisions made from our side (`account_id`, `user_id`, `kind`, `sh_message_id` / `sh_campaign_id`, `detail jsonb`, `created_at`).
- RLS: members read their own account's rows; writes only via n8n service role.

**Shorty Harris (with owners' OK):**
- `clients.partner_account boolean default false`.
- WF6: skip credit deduction when `partner_account` is true.
- Set `monthly_prospect_limit` / `max_campaigns` from our plan.

**n8n (new workflows):**
- `OB-Provision`: input = our account id. Creates the Shorty Harris client (status `draft`, `partner_account = true`), writes back `shorty_harris_account_ref`. Idempotent.
- `OB-Gateway`: one webhook for all dashboard calls. Verifies the user's Supabase token against our project, resolves the account from membership (never from the request body), reads `shorty_harris_account_ref`, then runs one allowed action with the Shorty Harris service credential. Allowed actions only: `overview`, `campaigns.list`, `campaigns.decide`, `emails.list`, `emails.approve`, `emails.edit`, `emails.reject`, `emails.rewrite`, `replies.list`, `hotleads.list`, `hotleads.update`. Returns only the fields the screens need.
- `OB-Activate`: flips the Shorty Harris client to `active` only when compliance fields are set, the mailbox is connected and healthy, and a plan is chosen. Also used for pause/resume.

### Phase 2: Onboarding additions
Files: `dashboard/src/features/onboarding/`.
- New step **"Email outreach"** (after CustomersStep): plan choice, tone picker, "never say" list.
- New step **"Your details"**: postal address, privacy URL, country, prefilled from the website reading where found. Required.
- New step **"Connect your email"**: Gmail / Workspace OAuth, then a health check (SPF/DKIM/DMARC via WF21 logic). Tip about a secondary domain.
- Summary card: "What we will and won't send to" (EU rules, generic mailboxes, country holds) in plain English.
- On finish: call `OB-Provision`, then `OB-Activate` when everything is ready. Account can finish onboarding without outbound and set it up later from Settings.

### Phase 3: We create the campaigns
- `OB-Campaign-Draft` (n8n): builds campaign proposals from `lead_settings`, `lead_segments`, products, website knowledge, and Shorty Harris `client_icp` / enrichment. Writes Shorty Harris `campaigns` with `status = pending_review`, `origin = 'sales_agent'`, estimated prospect range.
- Runs after activation and when the client asks for "more campaigns".
- **UI: Outbound → Campaigns** (`/outbound/campaigns`): each proposal shows who, where, how many, which product, language. Buttons: Approve, Adjust (edit targets/locations), Decline. Active campaigns show progress (prospects found, contacted, replies) and Pause/Resume.

### Phase 4: Email review (the core)
- `OB-Email-Check` (n8n, our side): runs on each new pending sequence. Checks against our KB + products + `never_say` + `lead_settings.turn_away`: unsupported prices/claims, wrong product, off-tone, turn-away match. Sets a badge (`checked` / `needs_look` + reasons). Auto-rewrites a failing email once. Stores the result on our side (new table `outbound_checks`: `sh_message_id`, `account_id`, `status`, `reasons jsonb`, `checked_at`).
- Tone: `email_tone` and `never_say` fed into WF2's brief (method confirmed in Phase 0).
- **UI: Outbound → Approvals** (`/outbound/approvals`), the main screen:
  - Grouped by campaign, one card per prospect: business, contact, "why them" (research observation + source link), the 4 emails as tabs, check badge with reasons.
  - Actions: Approve sequence, Edit (inline), Reject (with reason), quick rewrite buttons (shorter, warmer, more formal), "Approve all checked" per campaign.
  - Empty state and a count badge in the sidebar.
- Writes go through `OB-Gateway` and change only `messages.approval_status`, `subject`, `body`, `reject_reason`. `sendable_messages` stays in charge of sending.

### Phase 5: Replies and leads
- `OB-Sync` (n8n, scheduled): copies Shorty Harris replies and hot leads into our `threads` (`channel = 'email'`, `external_id = SH prospect id`) and `messages`, idempotent. Scores them with our lead scoring so they get a tier. Unsubscribes / stop intents mirrored to our `suppression`.
- **UI:**
  - **Inbox** (`dashboard/src/features/inbox/`): email threads appear next to chat with the existing `ChannelTag`; reply intent shown as a label; actions "Mark contacted / won / lost" update Shorty Harris `hot_leads` via the gateway.
  - **Outbound → Overview** (`/outbound`): sent, opened %, replies, interested, unsubscribes, waiting approval (from `weekly_client_summary` logic), plus "needs you" list.
  - **Overview** (`dashboard/src/features/overview/`): KPI cards and "Leads to follow up" include email leads; a split "Website chat vs Email".
- Hot lead alerts reuse `lead_settings.alert_emails` / `alert_tiers`.

### Phase 6: Pricing, limits and polish
- Usage meter (prospects used / allowance) in `features/settings/UsageSection.tsx`; outbound cost logged to `spend_log` (`kind = 'shorty_harris'`).
- Plan limits enforced in `OB-Campaign-Draft` and `OB-Gateway`; upgrade prompt when near the limit.
- **Settings → Channels**: "Email outbound" becomes **Live** with mailbox address, health, plan, Pause/Resume.
- Promote "Prospect Research v2" from test to live for partner clients.
- Weekly summary email (reuse WF28 logic or send from our side).
- Re-export every new n8n workflow JSON into `n8n/`; add migrations for every schema change.

## UI summary

| Where | Change |
|---|---|
| Sidebar (`components/Sidebar.tsx`) | New "Outbound" item with approvals count badge |
| `App.tsx` routes | `/outbound`, `/outbound/approvals`, `/outbound/campaigns` |
| New `features/outbound/` | `OutboundPage`, `ApprovalsPage`, `SequenceCard`, `CheckBadge`, `CampaignsPage`, `CampaignProposalCard`, hooks calling `OB-Gateway` |
| Onboarding | Email outreach, Your details, Connect your email steps |
| Inbox | Email threads, intent label, hot-lead status actions |
| Overview | Combined KPIs, chat vs email split |
| Settings → Channels | Email outbound card goes live |
| Settings → Usage | Prospect allowance meter |
| Settings (new section) | Outbound: tone, never-say list, compliance details, mailbox, plan |

## Workflows summary

| Workflow | Where | New/changed |
|---|---|---|
| OB-Provision | our n8n | new |
| OB-Gateway | our n8n | new |
| OB-Activate | our n8n | new |
| OB-Campaign-Draft | our n8n | new |
| OB-Email-Check | our n8n | new |
| OB-Sync | our n8n | new |
| WF6 Hot Lead Router | Shorty Harris | small change: skip credits for partner clients (owners' OK) |
| WF2 Message Generation | Shorty Harris | maybe: take tone/never-say from brief (confirm in Phase 0) |

## Risks and open items
- **Gmail restricted scope / Google verification** may block self-serve mailbox connection (Phase 0 check).
- **Owners' sign-off** needed for `partner_account` and the WF6 change. Real wholesale pricing to be agreed; placeholders until then.
- **Legal:** our terms must say we send on the client's instruction; client confirms postal address and lawful basis (EU).
- **Approval volume:** whole-sequence approval and "approve all checked" are required, not optional.
- **Connections:** the session needs both Supabase projects and both n8n servers connected.

## Order of delivery
Phase 0 → Phase 1 → Phase 4 (screens first on mock data, then live) → Phases 2, 3, 5 → Phase 6.
