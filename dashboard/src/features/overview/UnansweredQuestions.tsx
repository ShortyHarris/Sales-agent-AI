import { Link } from "react-router-dom"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useKbGaps } from "@/features/agent/useKbGaps"
import { formatShortTime } from "@/lib/format"

export function UnansweredQuestions() {
  const query = useKbGaps(5)
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Questions the agent could not answer"
        action={
          <Button asChild size="sm" variant="ghost">
            <Link to="/agent/knowledge?view=suggestions">View all</Link>
          </Button>
        }
      />
      <QueryView
        query={query}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            title="Nothing unanswered"
            hint="Add more knowledge so the agent stays ahead of new questions."
            action={
              <Button asChild size="sm" variant="outline">
                <Link to="/agent/knowledge">Add knowledge</Link>
              </Button>
            }
          />
        }
      >
        {(gaps) => (
          <ul className="divide-y">
            {gaps.map((gap) => (
              <li key={gap.id}>
                <Link to="/agent/knowledge?view=suggestions" className="flex items-baseline gap-3 px-4 py-3 -outline-offset-2 hover:bg-surface active:bg-surface">
                  <span className="line-clamp-2 min-w-0 flex-1 break-words">{gap.question}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">{gap.times_asked > 1 ? `Asked ${gap.times_asked}×` : formatShortTime(gap.last_asked_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </Card>
  )
}
