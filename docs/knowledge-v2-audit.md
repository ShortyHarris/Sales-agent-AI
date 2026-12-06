# Knowledge v2: Step 1 audit (file map)

Paths are under `dashboard/src/` unless stated.

## Existing files and what happens to them

| File | Today | Plan |
|---|---|---|
| `features/agent/AgentPage.tsx` | Tabs Products, Knowledge, Gaps, Behaviour, Test. Gap count badge on Gaps. | Remove Gaps tab. Move badge to Knowledge. Redirect `/agent/gaps` to `/agent/knowledge?view=suggestions` (Step 7). |
| `features/agent/KnowledgeTab.tsx` | Flat list in a Card, "indexing not connected" note. | Replace with Overview / Sources / Suggestions shell (Steps 5-7). |
| `features/agent/DocumentRow.tsx` | Row with Pending/Indexed/Failed badge, reads localStorage draft. | Replace with DataTable row and new status labels. Delete (Step 10). |
| `features/agent/AddKnowledgeDialog.tsx`, `KnowledgeForm.tsx`, `knowledgeForms.tsx` | Dialog with URL, Text, Q&A. Only title saved. | Replace with Add sheet (6 tabs). Delete (Step 10). |
| `features/agent/drafts.ts` | localStorage store of text. | Keep only to read old items for the migration banner (10.1), then delete. |
| `features/agent/useDocuments.ts` | Query and insert (title, source_url, status pending). | Rewrite: new columns, upload flow, realtime. |
| `features/agent/useKbGaps.ts` | Open gaps (`resolved=false`), resolve mutation. | Rewrite around `status`, `times_asked`, grouping. |
| `features/agent/GapsTab.tsx` | Simple list, "Add answer" opens Q&A dialog then marks resolved. Nothing is learned. | Replace with Suggestions view. Delete (Step 10). |
| `features/agent/ProductsTab.tsx`, `ProductRow.tsx` | Product list. | Add coverage ring and "Train this product" (Step 6). |
| `features/agent/TestTab.tsx` | Live widget iframe. Test chats are real. | Keep. Try-it drawer uses preview mode instead (Step 8). |
| `features/agent/useProducts.ts` | Products query, `MAX_ACTIVE_PRODUCTS`. | Reused for filter chips and checklist. |
| `features/overview/UnansweredQuestions.tsx` | Uses `useKbGaps(5)`, links to `/agent/gaps`. | Update to new hook and link to `?view=suggestions`. |
| `types/db.ts` | Generated Supabase types. `documents` has 7 columns. | Regenerate after the migration (Step 4). |
| `App.tsx` | Route `/agent/:tab?`. | Unchanged. |

## Reusable pieces confirmed present
`components/`: Avatar, ConfirmDialog, CopySnippet, DataTable, Disclosure, FormBits, FormLayout, Page, ScoreChip, TagInput, states (QueryView, EmptyState).
`components/ui/`: badge, button, card, choice-group, dialog, dropdown-menu, input, label, select, skeleton, switch, tabs.

Note: there is **no side drawer / sheet** in `components/ui` (only `dialog.tsx`), although the plan lists one. Step 5 will add a drawer variant built on the existing Radix dialog (no new library).

## Dependencies to add later
`mammoth` (DOCX text, Step 4), `papaparse` (CSV, Step 4). Nothing else.

## Backend facts found
- `supabase/migrations/20261201110257_kb_gaps.sql` already defines `kb_gaps` (id, account_id, thread_id, question, page_url, resolved, created_at), RLS policy `kb_gaps_member` using `is_member()` / `is_platform_admin()`, and `log_gap()` (service role only). Step 2 must keep `log_gap` working until Inbound Chat is switched to `kb_record_gap`.
- RLS helper to reuse for new tables: `public.is_member(account_id)` and `public.is_platform_admin()`.
- n8n exports in `n8n/`: Inbound Chat, KB Index Document, KB Search (agent tool), others. `TEMP: KB driver 3` is not exported (delete in n8n only). Update 2026-12-06: both `KB Index Document` and `TEMP: KB driver 3` are archived in n8n.
- `dashboard/README.md` "Needs backend" table (line 47) documents the localStorage and indexing gaps. Update in Step 10.

## Deviations to confirm
1. `docs/knowledge-v2-plan.md` is not in the repo, so I worked from the plan pasted in chat. Commit it there if you want it versioned.
2. Branch: this session must push to `claude/hopeful-ramanujan-od2yl6`, not `feat/knowledge-v2`. I will commit there.
3. Live DB schema has not been inspected yet. That happens at the start of Step 2 (Supabase MCP is available).
