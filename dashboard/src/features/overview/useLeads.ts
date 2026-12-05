import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

export function useLeads() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "leads", "pending"),
    queryFn: async () =>
      unwrap(
        await supabase
          .from("approvals")
          .select("id, thread_id, payload, created_at, threads(contact_name, preferred_contact)")
          .eq("account_id", account.id)
          .eq("kind", "lead")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(5),
      ) ?? [],
  })
}
