import { QueryView } from "@/components/states"
import { Card, CardHeader } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { useSpend } from "@/features/settings/useSpend"
import { formatUsd } from "@/lib/format"
import { cn } from "@/lib/utils"

export function SpendBar() {
  const { account } = useAccount()
  const query = useSpend(1)
  const cap = Number(account.monthly_spend_cap_usd)
  return (
    <Card>
      <CardHeader title="Spend this month" />
      <QueryView query={query} rows={1}>
        {(months) => {
          const spent = months[0]?.total ?? 0
          const ratio = cap > 0 ? spent / cap : 1
          const warn = ratio >= 0.8
          // Round down so the label never reads 80% or 100% before the warning does.
          const percent = Math.floor(ratio * 100)
          return (
            <div className="space-y-2 p-4">
              <div className="flex justify-between gap-3 tabular-nums">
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
