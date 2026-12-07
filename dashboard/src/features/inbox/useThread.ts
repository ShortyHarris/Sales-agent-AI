import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, fetchAll, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { POLL_MS } from "./useThreads"

export function useThread(threadId: string) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "thread", threadId),
    refetchInterval: POLL_MS,
    queryFn: async () =>
      unwrap(
        await supabase
          .from("threads")
          .select("*, approvals(id, kind, status, payload, created_at), thread_scores(tier, fit, intent, reason, route, positives, negatives, owner_label, scored_at, product_ids)")
          .eq("account_id", account.id)
          .eq("id", threadId)
          .maybeSingle(),
      ),
  })
}

export type ThreadDetail = NonNullable<ReturnType<typeof useThread>["data"]>

export function useMessages(threadId: string) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "messages", threadId),
    refetchInterval: POLL_MS,
    queryFn: () =>
      fetchAll((a, b) =>
        supabase.from("messages").select("*").eq("account_id", account.id).eq("thread_id", threadId).order("created_at").order("id").range(a, b),
      ),
  })
}
