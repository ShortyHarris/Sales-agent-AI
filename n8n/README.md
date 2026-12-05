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

## Re-exporting

Files here were exported on 2026-12-05 via the n8n MCP connector (name, nodes, connections, settings). Import with n8n > Import from File. After changing a workflow in n8n, download it again and overwrite the file here.
Exports hold credential names and IDs only, not the secrets themselves. Still check there are no API keys pasted into node parameters before you commit.
