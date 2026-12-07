import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "react-router-dom"
import { ScoreChip } from "@/components/ScoreChip"
import { QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { formatShortTime } from "@/lib/format"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

function useAlerts() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "lead-alerts"),
    refetchInterval: 30_000,
    queryFn: async () =>
      unwrap(
        await supabase
          .from("lead_alerts")
          .select("id, tier, created_at, thread_id, threads(contact_name, thread_scores(reason))")
          .eq("account_id", account.id)
          .is("seen_at", null)
          .order("created_at", { ascending: false })
          .limit(10),
      ) ?? [],
  })
}

/** Shows only while something is unseen, so the overview stays quiet otherwise. */
export function LeadAlerts() {
  const { account } = useAccount()
  const client = useQueryClient()
  const query = useAlerts()
  const seen = useMutation({
    mutationFn: async () => {
      unwrap(await supabase.from("lead_alerts").update({ seen_at: new Date().toISOString() }).eq("account_id", account.id).is("seen_at", null).select("id"))
    },
    onSettled: () => client.invalidateQueries({ queryKey: accountKey(account.id, "lead-alerts") }),
  })
  if (!query.data?.length) return null
  return (
    <Card>
      <CardHeader title="New leads to look at" action={<Button size="sm" variant="ghost" disabled={seen.isPending} onClick={() => seen.mutate()}>Mark all seen</Button>} />
      <QueryView query={query}>
        {(rows) => (
          <ul className="divide-y">
            {rows.map((row) => {
              const tier = row.tier === "hot" || row.tier === "warm" || row.tier === "cold" ? row.tier : undefined
              return (
                <li key={row.id}>
                  <Link to={`/inbox/${row.thread_id}`} className="block px-4 py-3 -outline-offset-2 hover:bg-surface active:bg-surface">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{row.threads?.contact_name || "Visitor"}</span>
                      <ScoreChip score={tier} />
                      <span className="ml-auto shrink-0 text-xs text-muted">{formatShortTime(row.created_at)}</span>
                    </div>
                    {row.threads?.thread_scores?.reason && <p className="mt-0.5 truncate text-muted">{row.threads.thread_scores.reason}</p>}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </QueryView>
    </Card>
  )
}
