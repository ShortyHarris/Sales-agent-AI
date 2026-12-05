import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

export function useMembers() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "members"),
    queryFn: async () => unwrap(await supabase.from("account_members").select("*").eq("account_id", account.id).order("created_at")) ?? [],
  })
}
