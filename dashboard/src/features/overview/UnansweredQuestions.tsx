import { Link } from "react-router-dom"
import { EmptyState, ListSkeleton, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useKbGaps } from "@/features/agent/useKbGaps"
import { useHasConversations } from "@/features/inbox/useHasConversations"
import { formatShortTime } from "@/lib/format"

function NoQuestions() {
  const hasAny = useHasConversations()
  if (hasAny === undefined) return <ListSkeleton rows={2} />
  return (
    <EmptyState
      title={hasAny ? "Nothing unanswered" : "No questions yet"}
      hint="Anything your agent cannot answer is listed here, so you can teach it."
      action={
        <Button asChild size="sm" variant="outline">
          <Link to="/agent/knowledge">Add knowledge</Link>
        </Button>
      }
    />
  )
}

export function UnansweredQuestions() {
  const query = useKbGaps(5)
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Unanswered questions"
        action={
          <Button asChild size="sm" variant="ghost">
            <Link to="/agent/knowledge?view=suggestions">View all</Link>
          </Button>
        }
      />
      <QueryView
        query={query}
        isEmpty={(d) => d.length === 0}
        empty={<NoQuestions />}
      >
        {(gaps) => (
          <ul className="divide-y">
            {gaps.map((gap) => (
              <li key={gap.id}>
                <Link to="/agent/knowledge?view=suggestions" className="block px-4 py-3 -outline-offset-2 transition-colors duration-150 hover:bg-surface active:bg-surface">
                  <span className="line-clamp-2 break-words">{gap.question}</span>
                  <span className="mt-0.5 block text-xs tabular-nums text-muted">{gap.times_asked > 1 ? `Asked ${gap.times_asked}×` : formatShortTime(gap.last_asked_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </Card>
  )
}
