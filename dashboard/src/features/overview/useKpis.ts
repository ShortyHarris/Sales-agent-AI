import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { daysAgo } from "@/lib/format"
import { accountKey } from "@/lib/query"
import { fetchKpis } from "./fetchKpis"

export function useKpis() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "kpis"),
    queryFn: async () => {
      const now = new Date().toISOString()
      const mid = daysAgo(30).toISOString()
      const [current, previous] = await Promise.all([
        fetchKpis(account.id, mid, now),
        fetchKpis(account.id, daysAgo(60).toISOString(), mid),
      ])
      return { current, previous }
    },
  })
}
