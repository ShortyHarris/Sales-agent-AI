import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, fetchAll } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { STARTED, STARTED_ROLE } from "@/lib/threads"

const DAYS = 30

export function useConversationsPerDay() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "per-day"),
    queryFn: async () => {
      // Local calendar days, oldest first.
      const dates = Array.from({ length: DAYS }, (_, i) => {
        const date = new Date()
        date.setHours(0, 0, 0, 0)
        date.setDate(date.getDate() - (DAYS - 1 - i))
        return date
      })
      const rows = await fetchAll((a, b) =>
        supabase
          .from("threads")
          .select(`created_at, ${STARTED}`)
          .eq("account_id", account.id)
          .eq(STARTED_ROLE, "user")
          .limit(1, { referencedTable: "started" })
          .gte("created_at", dates[0]!.toISOString())
          .order("created_at")
          .order("id")
          .range(a, b),
      )
      const counts = new Map<string, number>()
      for (const row of rows) {
        const day = new Date(row.created_at).toDateString()
        counts.set(day, (counts.get(day) ?? 0) + 1)
      }
      return dates.map((date) => ({
        day: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        conversations: counts.get(date.toDateString()) ?? 0,
      }))
    },
  })
}
