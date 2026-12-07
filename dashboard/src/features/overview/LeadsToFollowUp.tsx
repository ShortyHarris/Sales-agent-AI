// One list of people to get back to: newly flagged conversations first, then leads still waiting.
import { Link } from "react-router-dom"
import { ContactButton } from "@/components/ContactButton"
import { Check, UserPlus } from "@/components/icons"
import { ScoreChip } from "@/components/ScoreChip"
import { EmptyState, ListSkeleton, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useHasConversations } from "@/features/inbox/useHasConversations"
import { contactAction } from "@/lib/contact"
import { formatShortTime } from "@/lib/format"
import { leadScore, parseLead, type Score } from "@/lib/lead"
import { useLeadAlerts, useLeads, useMarkAlertsSeen } from "./useLeads"

type Row = {
  key: string
  threadId: string | null
  name: string
  score?: Score
  detail: string
  at: string
  isNew: boolean
  action: ReturnType<typeof contactAction>
}

type Leads = NonNullable<ReturnType<typeof useLeads>["data"]>
type Alerts = NonNullable<ReturnType<typeof useLeadAlerts>["data"]>

function toRows(leads: Leads, alerts: Alerts): Row[] {
  const fromLead = (row: Leads[number], isNew: boolean): Row => {
    const lead = parseLead(row.payload)
    return {
      key: row.id,
      threadId: row.thread_id,
      name: lead.name ?? row.threads?.contact_name ?? "Visitor",
      score: leadScore(row.threads?.thread_scores?.tier, lead.score),
      detail: lead.needs ?? lead.note ?? "No details yet",
      at: row.created_at,
      isNew,
      action: contactAction({
        preferred: row.threads?.preferred_contact ?? lead.preferred,
        email: lead.email ?? row.threads?.contact_email,
        phone: lead.phone ?? row.threads?.contact_phone,
      }),
    }
  }

  const flagged = new Set<string>()
  const fresh: Row[] = []
  for (const alert of alerts) {
    if (flagged.has(alert.thread_id)) continue
    flagged.add(alert.thread_id)
    const waiting = leads.find((l) => l.thread_id === alert.thread_id)
    if (waiting) {
      fresh.push(fromLead(waiting, true))
      continue
    }
    const thread = alert.threads
    fresh.push({
      key: alert.id,
      threadId: alert.thread_id,
      name: thread?.contact_name || "Visitor",
      score: leadScore(thread?.thread_scores?.tier ?? alert.tier),
      detail: thread?.thread_scores?.reason ?? "No details yet",
      at: alert.created_at,
      isNew: true,
      action: contactAction({ preferred: thread?.preferred_contact, email: thread?.contact_email, phone: thread?.contact_phone }),
    })
  }
  return [...fresh, ...leads.filter((l) => !l.thread_id || !flagged.has(l.thread_id)).map((l) => fromLead(l, false))]
}

function LeadRow({ row }: { row: Row }) {
  const body = (
    <>
      <div className="flex items-center gap-2">
        <span className="truncate font-medium">{row.name}</span>
        <ScoreChip score={row.score} />
        {row.isNew && <span className="shrink-0 rounded-full bg-sky px-2 text-xs font-medium leading-5 text-brand">New</span>}
        <span className="ml-auto shrink-0 text-xs tabular-nums text-muted">{formatShortTime(row.at)}</span>
      </div>
      <p className="mt-0.5 truncate text-muted">{row.detail}</p>
    </>
  )
  return (
    <li className="flex items-center transition-colors duration-150 hover:bg-surface">
      {row.threadId ? (
        <Link to={`/inbox/${row.threadId}`} className="min-w-0 flex-1 px-4 py-3 -outline-offset-2 active:bg-surface">
          {body}
        </Link>
      ) : (
        <div className="min-w-0 flex-1 px-4 py-3">{body}</div>
      )}
      {/* A fixed slot keeps the times in one column whether or not there is a button. */}
      <div className="flex w-12 shrink-0 justify-end pr-3 sm:w-32 sm:pr-4">
        {row.action && <ContactButton action={row.action} name={row.name} compact />}
      </div>
    </li>
  )
}

function NoLeads() {
  const hasAny = useHasConversations()
  if (hasAny === undefined) return <ListSkeleton rows={3} />
  if (hasAny) return <EmptyState icon={Check} tone="done" title="You're caught up" hint="No leads are waiting for a reply." />
  return (
    <EmptyState
      icon={UserPlus}
      title="Your leads will appear here"
      hint="When a visitor leaves an email or phone number, you can follow up from this list."
      action={
        <>
          <Button asChild size="sm">
            <Link to="/settings/install">Install widget</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/agent/test">Test the agent</Link>
          </Button>
        </>
      }
    />
  )
}

export function LeadsToFollowUp() {
  const leads = useLeads()
  const alerts = useLeadAlerts()
  const seen = useMarkAlertsSeen()
  // Wait for both, so rows do not jump when the second arrives. Failed alerts still leave the leads.
  const rows = leads.data && (alerts.data || alerts.error) ? toRows(leads.data, alerts.data ?? []) : undefined

  return (
    <Card>
      <CardHeader
        title="Leads to follow up"
        action={
          <div className="flex gap-1">
            {!!alerts.data?.length && (
              <Button size="sm" variant="ghost" disabled={seen.isPending} onClick={() => seen.mutate()}>
                Mark all seen
              </Button>
            )}
            <Button asChild size="sm" variant="ghost">
              <Link to="/inbox?tab=leads">View all</Link>
            </Button>
          </div>
        }
      />
      <QueryView
        query={{ data: rows, error: leads.error, refetch: leads.refetch }}
        isEmpty={(d) => d.length === 0}
        empty={<NoLeads />}
      >
        {(list) => (
          <ul className="divide-y">
            {list.map((row) => (
              <LeadRow key={row.key} row={row} />
            ))}
          </ul>
        )}
      </QueryView>
    </Card>
  )
}
