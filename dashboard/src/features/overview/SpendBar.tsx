import { Link } from "react-router-dom"
import { QueryView } from "@/components/states"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { useSpend } from "@/features/settings/useSpend"
import { formatUsd } from "@/lib/format"
import { cn } from "@/lib/utils"

export function SpendBar({ details = true }: { details?: boolean }) {
  const { account } = useAccount()
  const query = useSpend(1)
  const cap = Number(account.monthly_spend_cap_usd)
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="type-title">Spend this month</h2>
        {details && (
          <Link to="/settings/usage" className="rounded text-[13px] font-medium text-brand underline-offset-4 hover:underline">
            Details
          </Link>
        )}
      </div>
      <QueryView query={query} rows={1}>
        {(months) => {
          const spent = months[0]?.total ?? 0
          const ratio = cap > 0 ? spent / cap : 1
          const warn = ratio >= 0.8
          // Round down so the label never reads 80% or 100% before the warning does.
          const percent = Math.floor(ratio * 100)
          return (
            <div className="mt-3 space-y-2">
              <div className="flex justify-between gap-3 text-[13px] tabular-nums">
                <span className="font-medium">
                  {formatUsd(spent)} of {formatUsd(cap)}
                </span>
                <span className={warn ? "font-medium text-warning" : "text-muted"}>{spent > 0 && percent === 0 ? "<1" : percent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Spend against monthly cap" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, percent)}>
                <div className={cn("h-full rounded-full", spent > 0 && "min-w-2", warn ? "bg-warning" : "bg-accent")} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
              </div>
              {warn && <p className="text-[13px] text-warning">{ratio >= 1 ? "You have reached your monthly cap." : "You are close to your monthly cap."}</p>}
            </div>
          )
        }}
      </QueryView>
    </Card>
  )
}
