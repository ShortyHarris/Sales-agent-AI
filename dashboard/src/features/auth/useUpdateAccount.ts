import { useMutation, useQueryClient } from "@tanstack/react-query"
import { unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import type { TablesUpdate } from "@/types/db"
import { useAccount } from "./AccountProvider"
import { useUser } from "./AuthProvider"
import { membershipsKey } from "./useMemberships"

/** Columns members may change. widget_key, plan and the spend cap are blocked by a database trigger. */
export type AccountChanges = Omit<
  TablesUpdate<"accounts">,
  "id" | "widget_key" | "plan" | "monthly_spend_cap_usd" | "stripe_account_id" | "shorty_harris_account_ref"
>

export function useUpdateAccount() {
  const { account } = useAccount()
  const user = useUser()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (changes: AccountChanges) =>
      unwrap(await supabase.from("accounts").update(changes).eq("id", account.id).select().single()),
    onSuccess: () => client.invalidateQueries({ queryKey: membershipsKey(user.id) }),
  })
}
