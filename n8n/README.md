# n8n workflows

Exports of the workflows on `agent.shortyharris.com`. One JSON file per workflow.

| Workflow | ID | Purpose |
|---|---|---|
| Widget Script | EFk50F9Ovg3JH0ok | GET /webhook/widget: serves the embeddable widget JS with account config. Patch nodes add page detection, readable colours, product cards and section-aware nudges (each all or nothing). Patch Section Nudges reads the section on screen (headings, text, button labels; emails and phone numbers masked, forms skipped), asks for a nudge once the visitor pauses for 2.5s (and the `data-delay` has passed), waits while a cookie banner or other fixed panel covers the corner, shows at most 2 nudges per page view 12s apart, stops once the bubble is closed, and shows one tap-to-send option on phones |
| Inbound Chat | zP6b8Oqd2tP9h5zu | POST /webhook/inbound-chat: KB-grounded agent reply, compliance checks, escalation. Also reads the business lead types and asks qualifying questions one at a time, never gating price. The per-turn prompt ends with momentum checks: answer every question in the latest message, no yes/no permission questions, discovery questions that help the team, no implied service areas, no re-asking for contact right after it was ignored. Finalize Reply strips absolutely, definitely, certainly and of course. Has the `product_links` tool; `[[CARD: name]]` tags in the reply become `cards` in the response (Get Card Products, Attach Cards) |
| Page Nudge | Ql0ujQoPfg03KEOi | POST /webhook/page-nudge: teaser bubble + tap-to-send options for the section the visitor is reading (`page_section`, `page_text` from the widget). KB search uses the section text; the prompt keeps the bubble on that section's topic and the options in the business's own words. Parse Nudge rejects names not on the page or in the facts, and numbers in options that are not in the facts. Cached per page section for 7 days; up to 60 new nudges an hour per account. Older scripts without section text get the per-page behaviour |
| Save Contact (agent tool) | poa7bdZ1S4Iba4uU | Validates and saves visitor contact via save_lead |
| Product Links (agent tool) | KvkWa6LcX54YqB5B | Active products with price, audience, availability and FAQs. Gives the agent no raw links: it tags a product with `[[CARD: name]]` and the widget shows the card with its buttons |
| Product Import | caCVkROJAAvq4Wrs | POST /webhook/product-import: dashboard Import products. Checks the caller is a member, reads the chosen learned pages (`kb_chunks`), asks Gemini for the products on them and returns them for review. Saves nothing itself; logs spend |
| Escalate to Human (agent tool) | VLG1QiOrZvhKENDn | Marks thread escalated, creates pending approval |
| KB Search (agent tool) | 5a4nuvGGBVaNvypP | Embeds question, returns closest passages for one account (hybrid: meaning + keywords, `match_kb_chunks`) |
| KB Ingest | xWC7Zq94LMm3nDOE | POST /webhook/kb-ingest: called by the `kb_enqueue_document` database trigger. Checks the `x-kb-secret` header against Vault, runs the worker, and on error marks the item `failed` with a plain-language reason |
| KB Ingest Worker | 6M5Kpax8qu4AbhnA | Sub-workflow: reads one item (PDF, TXT/CSV/DOCX text, web page, website or sitemap discovery, text, Q&A), cleans and splits it, embeds with Gemini, saves to `kb_chunks`, labels topics and warnings, logs activity and spend |
| KB Answer | Trnd7GrnKs7POKVe | Sub-workflow: answers one question from an account's knowledge only, with sources. No thread, message, spend or gap. Has a Manual Test trigger for the editor |
| KB Preview | DBUiy3qYwGDJn9X0 | POST /webhook/kb-preview: dashboard Try it. Checks the caller's Supabase token is a member of the account, then calls KB Answer |
| KB Exam | MFm1EfuAvPMzyhc3 | POST /webhook/kb-exam: runs every saved exam question through KB Answer, grades against the must-mention words, saves results |
| KB Refresh | yOv4jnzYjPPS2NqB | Daily 03:17 UTC: `kb_queue_refresh()` re-queues weekly web pages and websites last read 7+ days ago |
| KB Conflict Check | NyGr7mRjAFSUzvO9 | Every 10 minutes: takes up to 3 learned sources not yet checked (`docs_to_conflict_check`), finds the closest passages in the account's other sources (`kb_conflict_context`), asks Gemini whether they give different answers (prices, fees, limits, policies) and files each as a suggestion with source `conflict` (`save_kb_conflicts`). A source learned again is checked again and its old disagreements are closed. Topics the owner already settled are not flagged again |
| Lead Scoring | ONkx7sCvNGJA15Ez | Every 2 minutes: finds chats quiet for 90 seconds with new visitor messages (`threads_to_score`), scores fit and interest with Gemini against the business lead rules (`lead_scoring_context`), saves tier, reason and alerts (`save_thread_score`) and logs spend. Skips accounts over their monthly cap. Tier: hot needs fit and interest 70+ and evidence: the visitor said who they are, made a commitment (left contact details or asked to start, book or buy) and sent 3+ messages or left contact. A visitor who has not said who they are is capped at fit 40; a single message without contact at interest 50. Warm needs fit 40+ and interest 35+. Also picks the products the visitor asked about (`save_thread_products`), shown in the Inbox |

Retired: `KB Index Document` (MFxRM5Gin5Rb3Tw5) is archived in n8n; the KB Ingest pair replaces it.

## Knowledge pipeline

When sources disagree, `match_kb_chunks` labels each passage as written by the business or from a website page and ranks the business's own words higher, so the agent uses the owner's answer until the owner resolves the suggestion.


1. The dashboard inserts or updates a `documents` row with status `pending`.
2. The `kb_enqueue_document` trigger posts `{ document_id }` to `/webhook/kb-ingest` with the Vault secret `kb_ingest_secret` in `x-kb-secret`.
3. KB Ingest answers 202 at once and runs KB Ingest Worker, which moves the row through `reading`, `learning` and `indexed`, or `failed` with a reason the dashboard shows as is.
4. Websites and sitemaps stop at `awaiting_review` with the found pages in `crawl_options.discovered`. The dashboard inserts the chosen pages as child rows, each learned on its own; the parent shows the total.
5. On a weekly refresh, a website only adds pages that were never offered before, so pages unticked in review stay out.

Pages built with JavaScript (the server sends an empty shell such as `<div id="root"></div>`) are read through Jina Reader's free tier (`r.jina.ai`, about 20 pages a minute, no key). The worker only uses it when the normal read finds almost no text, and retries with a pause when Jina is busy. Only public page addresses are sent there. To move off it, run Browserless next to n8n (needs about 2 GB RAM) and point `render()` in `HTML To Text` and `Discover Pages` at it.

Gemini (`7MySMwB2c4OqxOPi`) does embeddings (`gemini-embedding-001`, 1536 dimensions), topic labels and answers (`gemini-3.1-flash-lite`). The Preview and Exam `Check Member` nodes hold the Supabase publishable key, which is public by design; RLS decides membership.

## Re-exporting

Files here were exported on 2026-12-05 (KB workflows on 2026-12-06) via the n8n MCP connector (name, nodes, connections, settings). Import with n8n > Import from File. After changing a workflow in n8n, download it again and overwrite the file here.
Exports hold credential names and IDs only, not the secrets themselves. Still check there are no API keys pasted into node parameters before you commit.
