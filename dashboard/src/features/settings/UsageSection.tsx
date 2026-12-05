import { Link } from "react-router-dom"
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { DataTable } from "@/components/DataTable"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { axisTick, tooltipStyle } from "@/lib/chart"
import { formatUsd } from "@/lib/format"
import { useSpend } from "./useSpend"

export function UsageSection() {
  const { account } = useAccount()
  const query = useSpend(6)
  const cap = Number(account.monthly_spend_cap_usd)
  return (
    <div className="max-w-3xl space-y-4">
      <Card className="grid grid-cols-2 gap-4 p-4">
        <div>
          <p className="text-[13px] text-muted">Plan</p>
          <p className="text-lg font-semibold capitalize">{account.plan}</p>
        </div>
        <div>
          <p className="text-[13px] text-muted">Monthly spend cap</p>
          <p className="text-lg font-semibold">{formatUsd(cap)}</p>
        </div>
      </Card>
      <Card>
        <CardHeader title="Monthly spend, last 6 months" />
        <QueryView
          query={query}
          isEmpty={(d) => d.every((m) => m.total === 0)}
          empty={
            <EmptyState
              title="No spend yet"
              hint="Spend appears once your agent starts replying."
              action={
                <Button asChild size="sm" variant="outline">
                  <Link to="/agent/test">Test the agent</Link>
                </Button>
              }
            />
          }
        >
          {(data) => (
            <div className="p-4">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke="#e6e8eb" vertical={false} />
                    <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "#e6e8eb" }} />
                    <YAxis
                      tick={axisTick}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `$${v}`}
                      domain={[0, (max: number) => Math.ceil(Math.max(max, cap, 1) * 1.1)]}
                    />
                    <Tooltip cursor={{ fill: "#f1f2f4" }} contentStyle={tooltipStyle} formatter={(v) => formatUsd(Number(v))} />
                    <ReferenceLine y={cap} stroke="#b54708" strokeDasharray="4 4" label={{ value: "Cap", position: "insideTopRight", fontSize: 12, fill: "#b54708" }} />
                    <Bar dataKey="total" name="Spend" fill="var(--accent-mark)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <DataTable head={["Month", "Spend"]} rows={data.map((m) => [m.month, formatUsd(m.total)])} />
            </div>
          )}
        </QueryView>
      </Card>
    </div>
  )
}
