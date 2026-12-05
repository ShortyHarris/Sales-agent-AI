import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { utcMonthStart } from "@/lib/format"
import { accountKey, fetchAll } from "@/lib/query"
import { supabase } from "@/lib/supabase"

/** Spend per UTC month, oldest first, ending with the current month. */
export function useSpend(months: number) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "spend", months),
    queryFn: async () => {
      const rows = await fetchAll((a, b) =>
        supabase
          .from("spend_log")
          .select("cost_usd, created_at")
          .eq("account_id", account.id)
          .gte("created_at", utcMonthStart(months - 1).toISOString())
          .order("created_at")
          .order("id")
          .range(a, b),
      )
      const totals = new Map<string, number>()
      for (const row of rows) {
        const key = new Date(row.created_at).toISOString().slice(0, 7)
        totals.set(key, (totals.get(key) ?? 0) + Number(row.cost_usd))
      }
      return Array.from({ length: months }, (_, i) => {
        const start = utcMonthStart(months - 1 - i)
        return {
          month: start.toLocaleDateString(undefined, { month: "short", year: "2-digit", timeZone: "UTC" }),
          total: totals.get(start.toISOString().slice(0, 7)) ?? 0,
        }
      })
    },
  })
}
