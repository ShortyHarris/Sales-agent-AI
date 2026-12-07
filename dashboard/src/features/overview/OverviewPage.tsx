import { useSearchParams } from "react-router-dom"
import { AlertTriangle } from "@/components/icons"
import { Page } from "@/components/Page"
import { useAccount } from "@/features/auth/AccountProvider"
import { cn } from "@/lib/utils"
import { ConversationsChart } from "./ConversationsChart"
import { KpiCards } from "./KpiCards"
import { LeadsToFollowUp } from "./LeadsToFollowUp"
import { RANGES, type Days } from "./range"
import { SpendBar } from "./SpendBar"
import { UnansweredQuestions } from "./UnansweredQuestions"

function RangeSwitch({ days, onChange }: { days: Days; onChange: (days: Days) => void }) {
  return (
    <div role="group" aria-label="Time range" className="flex gap-0.5 rounded-full border bg-panel p-0.5">
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={days === r}
          onClick={() => onChange(r)}
          className={cn(
            "h-7 rounded-full px-3 text-[13px] font-medium tabular-nums transition-[transform,background-color,color] duration-150 ease-out motion-safe:active:scale-[0.97]",
            days === r ? "bg-brand text-white" : "text-muted hover:bg-surface hover:text-ink",
          )}
        >
          {r} days
        </button>
      ))}
    </div>
  )
}

export function OverviewPage() {
  const { account } = useAccount()
  const [params, setParams] = useSearchParams()
  // The range lives in the address, so coming back from the inbox keeps it.
  const days = RANGES.find((r) => String(r) === params.get("days")) ?? 30

  return (
    <Page title="Overview" action={<RangeSwitch days={days} onChange={(d) => setParams(d === 30 ? {} : { days: String(d) }, { replace: true })} />}>
      {account.paused && (
        <p role="status" className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
          <AlertTriangle aria-hidden className="size-5 shrink-0" />
          Your agent is paused, so it may not reply to visitors.
        </p>
      )}
      <KpiCards days={days} />
      {/* What needs the owner is widest and first; upkeep sits to the side. */}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <LeadsToFollowUp />
          <ConversationsChart days={days} />
        </div>
        <div className="min-w-0 space-y-5">
          <UnansweredQuestions />
          <SpendBar />
        </div>
      </div>
    </Page>
  )
}
