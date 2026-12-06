import { Link } from "react-router-dom"
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { DataTable } from "@/components/DataTable"
import { FormRow } from "@/components/FormLayout"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { axisTick, tooltipStyle } from "@/lib/chart"
import { formatUsd } from "@/lib/format"
import { useSpend } from "./useSpend"

export function UsageSection() {
  const { account } = useAccount()
  const query = useSpend(6)
  const cap = Number(account.monthly_spend_cap_usd)
  return (
    <div className="max-w-[960px] divide-y">
      <FormRow title="Plan" hint="Your plan and its monthly limit.">
        <div className="grid grid-cols-2 gap-4">
          <Card className="p-4">
            <p className="text-[13px] text-muted">Plan</p>
            <p className="font-display text-2xl font-semibold capitalize">{account.plan}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[13px] text-muted">Monthly spend cap</p>
            <p className="font-display text-2xl font-semibold tabular-nums">{formatUsd(cap)}</p>
          </Card>
        </div>
      </FormRow>
      <FormRow title="Monthly spend" hint="The last 6 months.">
        <Card>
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
                      <CartesianGrid stroke="#2a2e37" vertical={false} />
                      <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "#2a2e37" }} />
                      <YAxis
                        tick={axisTick}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v: number) => `$${v}`}
                        domain={[0, (max: number) => Math.ceil(Math.max(max, cap, 1) * 1.1)]}
                      />
                      <Tooltip cursor={{ fill: "#1c1f26" }} contentStyle={tooltipStyle} formatter={(v) => formatUsd(Number(v))} />
                      <ReferenceLine y={cap} stroke="#fdb022" strokeDasharray="4 4" label={{ value: "Cap", position: "insideTopRight", fontSize: 12, fill: "#fdb022" }} />
                      <Bar dataKey="total" name="Spend" fill="var(--accent-mark)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <DataTable head={["Month", "Spend"]} rows={data.map((m) => [m.month, formatUsd(m.total)])} />
              </div>
            )}
          </QueryView>
        </Card>
      </FormRow>
    </div>
  )
}
