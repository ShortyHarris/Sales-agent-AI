import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { STARTED, STARTED_ROLE } from "@/lib/threads"
import { POLL_MS } from "./useThreads"

/**
 * Whether any visitor has ever written. Empty states need it to tell "nothing has happened yet"
 * from "nothing right now". Undefined while unknown; a failed check counts as true, so nobody is
 * told to install a chat they may already have.
 */
export function useHasConversations(): boolean | undefined {
  const { account } = useAccount()
  const query = useQuery({
    queryKey: accountKey(account.id, "threads", "any"),
    refetchInterval: (q) => (q.state.data ? false : POLL_MS),
    queryFn: async () => {
      const rows = unwrap(await supabase.from("threads").select(`id, ${STARTED}`).eq(STARTED_ROLE, "user").eq("account_id", account.id).limit(1))
      return Boolean(rows?.length)
    },
  })
  return query.data ?? (query.error ? true : undefined)
}
