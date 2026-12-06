import { fetchAll } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { STARTED, STARTED_ROLE } from "@/lib/threads"

export type Kpis = { conversations: number; leads: number; hotLeads: number; needsHuman: number }

function count(result: { count: number | null; error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message)
  return result.count ?? 0
}

export async function fetchKpis(accountId: string, from: string, to: string): Promise<Kpis> {
  const threads = () =>
    supabase
      .from("threads")
      .select(`id, ${STARTED}`, { count: "exact", head: true })
      .eq("account_id", accountId)
      .eq(STARTED_ROLE, "user")
      .gte("created_at", from)
      .lt("created_at", to)
  const leads = () =>
    supabase
      .from("approvals")
      .select("id", { count: "exact", head: true })
      .eq("account_id", accountId)
      .eq("kind", "lead")
      .gte("created_at", from)
      .lt("created_at", to)

  const [conversations, allLeads, hotLeads, escalated, pending] = await Promise.all([
    threads().then(count),
    leads().then(count),
    leads().eq("payload->>score", "hot").then(count),
    fetchAll((a, b) =>
      supabase
        .from("threads")
        .select("id")
        .eq("account_id", accountId)
        .eq("status", "escalated")
        .gte("created_at", from)
        .lt("created_at", to)
        .order("id")
        .range(a, b),
    ),
    fetchAll((a, b) =>
      supabase
        .from("approvals")
        .select("id, thread_id")
        .eq("account_id", accountId)
        .eq("status", "pending")
        .neq("kind", "lead")
        .gte("created_at", from)
        .lt("created_at", to)
        .order("id")
        .range(a, b),
    ),
  ])

  // A conversation that is both escalated and waiting on an approval counts once.
  const needsHuman = new Set([...escalated.map((t) => t.id), ...pending.map((p) => p.thread_id ?? p.id)]).size
  return { conversations, leads: allLeads, hotLeads, needsHuman }
}
