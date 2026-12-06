import { Link } from "react-router-dom"
import { ScoreChip } from "@/components/ScoreChip"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { CONTACT_LABELS, parseLead } from "@/lib/lead"
import { useLeads } from "./useLeads"

export function LeadsToFollowUp() {
  const query = useLeads()
  return (
    <Card className="flex flex-col">
      <CardHeader title="Leads to follow up" />
      <QueryView
        query={query}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            title="No leads waiting"
            hint="Try your own widget to see how a lead is captured."
            action={
              <Button asChild size="sm" variant="outline">
                <Link to="/agent/test">Test the agent</Link>
              </Button>
            }
          />
        }
      >
        {(rows) => (
          <ul className="divide-y">
            {rows.map((row) => {
              const lead = parseLead(row.payload)
              const preferred = row.threads?.preferred_contact ?? lead.preferred
              const body = (
                <>
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{lead.name ?? row.threads?.contact_name ?? "Visitor"}</span>
                    <ScoreChip score={lead.score} />
                    <span className="ml-auto shrink-0 text-xs text-muted">{preferred ? (CONTACT_LABELS[preferred] ?? preferred) : "No preference"}</span>
                  </div>
                  <p className="mt-0.5 truncate text-muted">{lead.needs ?? lead.note ?? "No details yet"}</p>
                </>
              )
              return (
                <li key={row.id}>
                  {row.thread_id ? (
                    <Link to={`/inbox/${row.thread_id}`} className="block px-4 py-3 -outline-offset-2 hover:bg-surface active:bg-surface">
                      {body}
                    </Link>
                  ) : (
                    <div className="px-4 py-3">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </QueryView>
    </Card>
  )
}
