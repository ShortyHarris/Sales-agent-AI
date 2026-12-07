import { useQuery } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey } from "@/lib/query"
import { fetchKpis } from "./fetchKpis"
import { rangeStart, type Days } from "./range"

export function useKpis(days: Days) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "kpis", days),
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === account.id ? previous : undefined),
    queryFn: async () => {
      const now = new Date()
      const from = rangeStart(days)
      // The same stretch of time, one range earlier.
      const earlier = (date: Date) => {
        const copy = new Date(date)
        copy.setDate(copy.getDate() - days)
        return copy.toISOString()
      }
      const [current, previous] = await Promise.all([
        fetchKpis(account.id, from.toISOString(), now.toISOString()),
        fetchKpis(account.id, earlier(from), earlier(now)),
      ])
      return { current, previous }
    },
  })
}
