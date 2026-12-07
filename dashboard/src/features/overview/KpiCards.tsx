import { Link } from "react-router-dom"
import { ArrowDown, ArrowUp, ChevronRight } from "@/components/icons"
import { ErrorState } from "@/components/states"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { Kpis } from "./fetchKpis"
import type { Days } from "./range"
import { useKpis } from "./useKpis"

const cards: { key: keyof Kpis; label: string; to: string }[] = [
  { key: "conversations", label: "Conversations", to: "/inbox" },
  { key: "leads", label: "Leads", to: "/inbox?tab=leads" },
  { key: "hotLeads", label: "Hot leads", to: "/inbox?tab=hot" },
  { key: "needsHuman", label: "Needs human", to: "/inbox?tab=human" },
]

function Delta({ current, previous }: { current: number; previous: number }) {
  const Arrow = current > previous ? ArrowUp : current < previous ? ArrowDown : null
  const text =
    current === previous
      ? current === 0
        ? "None yet"
        : "No change"
      : previous === 0
        ? "Up from 0"
        : `${Math.abs(Math.round(((current - previous) / previous) * 100))}% from ${previous.toLocaleString()}`
  return (
    <p className="flex items-center gap-1 text-xs tabular-nums text-muted">
      {Arrow && <Arrow aria-label={current > previous ? "Up" : "Down"} className="size-3 shrink-0" />}
      {text}
    </p>
  )
}

export function KpiCards({ days }: { days: Days }) {
  const query = useKpis(days)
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
        {cards.map(({ key, label, to }) => (
          <Link
            key={key}
            to={to}
            className="group rounded-2xl border bg-panel p-4 transition-[transform,border-color] duration-150 ease-out hover:border-brand motion-safe:active:scale-[0.98]"
          >
            <p className="flex items-center justify-between gap-2 text-sm font-medium text-muted">
              {label}
              <ChevronRight aria-hidden className="size-4 shrink-0 transition-colors duration-150 group-hover:text-brand" />
            </p>
            {query.data ? (
              // The old figures stay, dimmed, while another range loads.
              <div className={cn("transition-opacity duration-150", query.isPlaceholderData && "opacity-50")}>
                <p className="mt-1 type-stat">{query.data.current[key].toLocaleString()}</p>
                <Delta current={query.data.current[key]} previous={query.data.previous[key]} />
              </div>
            ) : (
              <>
                <Skeleton className="mt-1 h-8 w-16" />
                <Skeleton className="my-0.5 h-3 w-24" />
              </>
            )}
          </Link>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        Last {days} days compared with the {days} days before.
      </p>
    </div>
  )
}
