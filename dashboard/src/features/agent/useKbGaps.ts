import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

/** Open suggestions, most asked first. Used by the Overview card and the Knowledge tab badge. */
export function useKbGaps(limit = 100) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "gaps", limit),
    queryFn: async () =>
      unwrap(
        await supabase
          .from("kb_gaps")
          .select("*")
          .eq("account_id", account.id)
          .eq("status", "open")
          .order("times_asked", { ascending: false })
          .order("last_asked_at", { ascending: false })
          .limit(limit),
      ) ?? [],
  })
}
