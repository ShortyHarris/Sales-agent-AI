import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { STARTED, STARTED_ROLE } from "@/lib/threads"

export type InboxTab = "all" | "leads" | "human" | "closed" | "hot" | "warm" | "cold"

/** Realtime covers new rows when it is enabled; polling covers the rest. */
export const POLL_MS = 30_000

export function useThreads(tab: InboxTab, search: string, limit: number) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "threads", tab, search, limit),
    // Keep the old rows while filtering, but never show another account's rows.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === account.id ? previous : undefined),
    refetchInterval: POLL_MS,
    queryFn: async () => {
      let scoredIds: string[] | null = null
      if (tab === "hot" || tab === "warm" || tab === "cold") {
        const rows = unwrap(
          await supabase.from("thread_scores").select("thread_id").eq("account_id", account.id).eq("tier", tab).order("scored_at", { ascending: false })
            // A search has to look further back than the page being shown.
            .limit(search.trim() ? Math.max(limit, 200) : limit),
        )
        scoredIds = (rows ?? []).map((r) => r.thread_id)
      }
      let query = supabase
        .from("threads")
        .select(`*, messages(content, role, created_at), approvals(id, kind, status, payload, created_at), thread_scores(tier, fit, intent, reason, route, owner_label), ${STARTED}`)
        .eq(STARTED_ROLE, "user")
        .limit(1, { referencedTable: "started" })
        .eq("account_id", account.id)
        .neq("messages.role", "system")
        .order("updated_at", { ascending: false })
        .order("created_at", { referencedTable: "messages", ascending: false })
        .limit(1, { referencedTable: "messages" })
        .limit(limit)
      if (scoredIds) query = query.in("id", scoredIds)
      if (tab === "leads") query = query.or("contact_email.not.is.null,contact_phone.not.is.null")
      if (tab === "human") query = query.eq("status", "escalated")
      if (tab === "closed") query = query.eq("status", "closed")
      // Strip characters that are syntax in a PostgREST filter.
      const term = search.replace(/[,()"\\%*]/g, " ").trim()
      if (term) query = query.or(`contact_name.ilike."%${term}%",contact_email.ilike."%${term}%",contact_phone.ilike."%${term}%"`)
      return unwrap(await query) ?? []
    },
  })
}

export type ThreadListItem = NonNullable<ReturnType<typeof useThreads>["data"]>[number]
