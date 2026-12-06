import { ErrorState } from "@/components/states"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { Kpis } from "./fetchKpis"
import { useKpis } from "./useKpis"

const cards: { key: keyof Kpis; label: string }[] = [
  { key: "conversations", label: "Conversations" },
  { key: "leads", label: "Leads" },
  { key: "hotLeads", label: "Hot leads" },
  { key: "needsHuman", label: "Needs human" },
]

function delta(current: number, previous: number) {
  if (current === previous) return "No change"
  if (previous === 0) return "Up from 0"
  const pct = Math.round(((current - previous) / previous) * 100)
  return `${current > previous ? "Up" : "Down"} ${Math.abs(pct)}% from ${previous}`
}

export function KpiCards() {
  const query = useKpis()
  if (query.error && !query.data) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    )
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ key, label }) => (
          <Card key={key} className="p-4">
            <p className="text-[13px] text-muted">{label}</p>
            {query.data ? (
              <>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums tracking-tight">{query.data.current[key].toLocaleString()}</p>
                <p className="text-xs tabular-nums text-muted">{delta(query.data.current[key], query.data.previous[key])}</p>
              </>
            ) : (
              <>
                <Skeleton className="mt-1 h-8 w-16" />
                <Skeleton className="my-0.5 h-3 w-24" />
              </>
            )}
          </Card>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Last 30 days compared with the 30 days before.</p>
    </div>
  )
}
