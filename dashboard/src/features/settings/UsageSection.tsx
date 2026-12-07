import { Link } from "react-router-dom"
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { DataTable } from "@/components/DataTable"
import { FormRow } from "@/components/FormLayout"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { SpendBar } from "@/features/overview/SpendBar"
import { useAccount } from "@/features/auth/AccountProvider"
import { axisTick, tooltipStyle } from "@/lib/chart"
import { formatUsd, utcMonthStart } from "@/lib/format"
import { useSpend } from "./useSpend"

export function UsageSection() {
  const { account } = useAccount()
  const query = useSpend(6)
  const cap = Number(account.monthly_spend_cap_usd)
  return (
    <div className="max-w-[960px] divide-y">
      <FormRow title="This month" hint="An estimate of what your agent has used.">
        <SpendBar details={false} />
        <p className="text-[13px] text-muted">
          You are on the <span className="font-medium capitalize text-ink">{account.plan}</span> plan. The count starts again on{" "}
          {utcMonthStart(-1).toLocaleDateString(undefined, { day: "numeric", month: "long", timeZone: "UTC" })}. At the limit, visitors are told the chat cannot continue and new chats are not scored.
        </p>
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
            {(data) => {
              // A round top, so the axis reads in whole steps.
              const top = Math.ceil((Math.max(...data.map((m) => m.total), cap, 1) * 1.1) / 10) * 10
              return (
              <div className="p-4">
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid stroke="#e5e7eb" vertical={false} />
                      <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "#e5e7eb" }} />
                      <YAxis
                        tick={axisTick}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v: number) => `$${v}`}
                        domain={[0, top]}
                        ticks={[0, top / 2, top]}
                      />
                      <Tooltip isAnimationActive={false} cursor={{ fill: "#f4f5f7" }} contentStyle={tooltipStyle} formatter={(v) => formatUsd(Number(v))} />
                      <ReferenceLine y={cap} stroke="#935300" strokeDasharray="4 4" label={{ value: "Cap", position: "insideTopRight", fontSize: 12, fill: "#935300" }} />
                      <Bar dataKey="total" name="Spend" fill="var(--accent-mark)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <DataTable head={["Month", "Spend"]} rows={data.map((m) => [m.month, formatUsd(m.total)])} />
              </div>
              )
            }}
          </QueryView>
        </Card>
      </FormRow>
    </div>
  )
}
