import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

/** The newest website chat is the evidence that the widget is connected. */
export function useConnectionCheck() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "connection"),
    enabled: false,
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from("threads")
          .select("updated_at")
          .eq("account_id", account.id)
          .eq("channel", "chat_widget")
          .order("updated_at", { ascending: false })
          .limit(1),
      )
      return rows?.[0]?.updated_at ?? null
    },
  })
}
