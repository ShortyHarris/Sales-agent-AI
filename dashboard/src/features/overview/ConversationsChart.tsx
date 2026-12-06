import { Link } from "react-router-dom"
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { DataTable } from "@/components/DataTable"
import { axisTick, tooltipStyle } from "@/lib/chart"
import { useConversationsPerDay } from "./useConversationsPerDay"

export function ConversationsChart() {
  const query = useConversationsPerDay()
  return (
    <Card>
      <CardHeader title="Conversations per day, last 30 days" />
      <QueryView
        query={query}
        skeleton={
          <div className="p-4" aria-busy="true" aria-label="Loading">
            <Skeleton className="h-60" />
            <Skeleton className="mt-2 h-4 w-24" />
          </div>
        }
        isEmpty={(d) => d.every((p) => p.conversations === 0)}
        empty={
          <EmptyState
            title="No conversations yet"
            hint="Install the widget on your website to start receiving them."
            action={
              <Button asChild size="sm">
                <Link to="/settings/install">Install widget</Link>
              </Button>
            }
          />
        }
      >
        {(data) => (
          <div className="p-4">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="#2a2e37" vertical={false} />
                  <XAxis dataKey="day" tick={axisTick} tickLine={false} axisLine={{ stroke: "#2a2e37" }} minTickGap={32} />
                  <YAxis width={36} tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip isAnimationActive={false} cursor={{ stroke: "#9aa1ad", strokeDasharray: "3 3" }} contentStyle={tooltipStyle} />
                  <Line dataKey="conversations" name="Conversations" stroke="var(--accent-mark)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <DataTable head={["Day", "Conversations"]} rows={data.map((p) => [p.day, p.conversations])} />
          </div>
        )}
      </QueryView>
    </Card>
  )
}
