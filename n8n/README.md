# n8n workflows

Exports of the workflows on `agent.shortyharris.com`. One JSON file per workflow.

| Workflow | ID | Purpose |
|---|---|---|
| Widget Script | EFk50F9Ovg3JH0ok | GET /webhook/widget: serves the embeddable widget JS with account config |
| Inbound Chat | zP6b8Oqd2tP9h5zu | POST /webhook/inbound-chat: KB-grounded agent reply, compliance checks, escalation |
| Page Nudge | Ql0ujQoPfg03KEOi | POST /webhook/page-nudge: page-specific teaser bubble + chips (cached per page) |
| Save Contact (agent tool) | poa7bdZ1S4Iba4uU | Validates and saves visitor contact via save_lead |
| Product Links (agent tool) | KvkWa6LcX54YqB5B | Active products with price and checkout links |
| Escalate to Human (agent tool) | VLG1QiOrZvhKENDn | Marks thread escalated, creates pending approval |
| KB Search (agent tool) | 5a4nuvGGBVaNvypP | Embeds question, returns closest passages for one account |
| KB Index Document | MFxRM5Gin5Rb3Tw5 | Chunks, embeds and stores a document |

## How to export

In n8n: Workflows list, select all, then Download. Save each file here as `<workflow-name>.json`.
Exports hold credential names and IDs only, not the secrets themselves. Still check there are no API keys pasted into node parameters before you commit.
