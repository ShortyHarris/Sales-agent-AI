import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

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
          .eq("resolved", false)
          .order("created_at", { ascending: false })
          .limit(limit),
      ) ?? [],
  })
}

export function useResolveGap() {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (gapId: string) => {
      unwrap(await supabase.from("kb_gaps").update({ resolved: true }).eq("account_id", account.id).eq("id", gapId).select("id").single())
    },
    onSuccess: () => client.invalidateQueries({ queryKey: accountKey(account.id, "gaps") }),
  })
}
