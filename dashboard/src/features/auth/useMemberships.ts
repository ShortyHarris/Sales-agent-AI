import { useQuery } from "@tanstack/react-query"
import { unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import type { Tables } from "@/types/db"
import { useUser } from "./AuthProvider"

export type Account = Tables<"accounts">
export type Membership = { role: string; account: Account }

export const membershipsKey = (userId: string) => ["memberships", userId] as const

export function useMemberships() {
  const user = useUser()
  return useQuery({
    queryKey: membershipsKey(user.id),
    queryFn: async (): Promise<Membership[]> => {
      // Filter by user: platform admins can otherwise read every membership.
      const rows = unwrap(
        await supabase.from("account_members").select("role, accounts(*)").eq("user_id", user.id).order("created_at"),
      )
      return (rows ?? []).flatMap((r) => (r.accounts ? [{ role: r.role, account: r.accounts }] : []))
    },
  })
}
