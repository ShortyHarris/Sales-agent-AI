import { useState } from "react"
import { Link } from "react-router-dom"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { EmptyState, ListSkeleton, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useHasConversations } from "@/features/inbox/useHasConversations"
import { NumbersTable } from "@/components/DataTable"
import { axisTick, tooltipStyle } from "@/lib/chart"
import { cn } from "@/lib/utils"
import type { Days } from "./range"
import { useConversationsPerDay } from "./useConversationsPerDay"

function NoConversations({ days }: { days: Days }) {
  const hasAny = useHasConversations()
  if (hasAny === undefined) return <ListSkeleton rows={3} />
  // Before the first chat, the leads card above already asks for the install.
  if (!hasAny) return <EmptyState title="No conversations yet" hint="Your daily conversations will be charted here." />
  return (
    <EmptyState
      title={`No conversations in the last ${days} days`}
      hint="If that is unexpected, check the chat is still on your website."
      action={
        <Button asChild size="sm" variant="outline">
          <Link to="/settings/install">Check the connection</Link>
        </Button>
      }
    />
  )
}

export function ConversationsChart({ days }: { days: Days }) {
  const query = useConversationsPerDay(days)
  const [asTable, setAsTable] = useState(false)
  const hasData = query.data?.some((p) => p.conversations > 0)
  return (
    <Card>
      <CardHeader
        title="Conversations per day"
        action={
          hasData && (
            <Button variant="ghost" size="sm" onClick={() => setAsTable((v) => !v)}>
              {asTable ? "View as chart" : "View as table"}
            </Button>
          )
        }
      />
      <QueryView
        query={query}
        skeleton={
          <div className="p-4" aria-busy="true" aria-label="Loading">
            <Skeleton className="h-56" />
          </div>
        }
        isEmpty={(d) => d.every((p) => p.conversations === 0)}
        empty={<NoConversations days={days} />}
      >
        {(data) => (
          <div className={cn("p-4 transition-opacity duration-150", query.isPlaceholderData && "opacity-50")}>
            {/* Both views share one height, so switching never moves the page. */}
            <div className={cn("h-56", asTable && "overflow-y-auto text-[13px] text-muted")}>
              {asTable ? (
                <NumbersTable head={["Day", "Conversations"]} rows={data.map((p) => [p.day, p.conversations])} />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="conversations-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-mark)" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="var(--accent-mark)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#eef0f3" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="day" tick={axisTick} tickLine={false} axisLine={false} tickMargin={10} minTickGap={32} />
                    <YAxis width={36} tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip isAnimationActive={false} cursor={{ stroke: "#d1d5db" }} contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="conversations" name="Conversations" stroke="var(--accent-mark)" strokeWidth={2} strokeLinecap="round" fill="url(#conversations-fill)" dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: "#ffffff" }} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}
      </QueryView>
    </Card>
  )
}
