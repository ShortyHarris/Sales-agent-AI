import { Badge } from "@/components/ui/badge"
import type { ReactNode } from "react"
import { ScoreChip } from "@/components/ScoreChip"
import { formatDateTime } from "@/lib/format"
import { CONTACT_LABELS, currentLead, parseLead } from "@/lib/lead"
import { Button } from "@/components/ui/button"
import { ContactAvatar } from "./ContactAvatar"
import { useLabelLead } from "./useThreadActions"
import { useProducts } from "@/features/agent/useProducts"
import { channelLabel, followUpLabel, followUpTone, statusTone, statusLabel } from "./labels"
import type { ThreadDetail } from "./useThread"

/** Lists only the rows that have a value, so unknown fields do not bury the known ones. */
function Section({ title, rows, empty }: { title: string; rows: [string, ReactNode][]; empty?: string }) {
  const known = rows.filter(([, value]) => value)
  return (
    <section className="border-b p-4 last:border-b-0">
      <h3 className="type-subtitle mb-2.5">{title}</h3>
      {known.length === 0 ? (
        <p className="text-[13px] text-muted">{empty}</p>
      ) : (
        <dl className="space-y-2">
          {known.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[88px_1fr] gap-2 text-[13px]">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}


const ROUTE_LABELS: Record<string, string> = { talk_to_team: "Talk to your team", self_serve: "Self-serve", not_a_fit: "Not a fit" }

function ScoreSection({ thread }: { thread: ThreadDetail }) {
  const label = useLabelLead()
  const products = useProducts()
  const score = thread.thread_scores
  if (!score) return null
  const asked = (score.product_ids ?? []).flatMap((id) => products.data?.find((p) => p.id === id) ?? [])
  const tier = score.tier === "hot" || score.tier === "warm" || score.tier === "cold" ? score.tier : undefined
  const pick = (next: "good" | "waste") => label.mutate({ threadId: thread.id, label: score.owner_label === next ? null : next })
  return (
    <section className="border-b p-4">
      <h3 className="type-subtitle mb-2.5">Lead score</h3>
      <div className="space-y-2 text-[13px]">
        <div className="flex items-center gap-2">
          <ScoreChip score={tier} />
          <span className="tabular-nums text-muted">Fit {score.fit}/100 · Interest {score.intent}/100</span>
        </div>
        {score.reason && <p>{score.reason}</p>}
        {asked.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted">Asked about:</span>
            {asked.map((p) => (
              <span key={p.id} className="rounded-full border px-2 py-0.5 text-xs">{p.name}</span>
            ))}
          </div>
        )}
        {score.route && <p className="text-muted">Suggested: {ROUTE_LABELS[score.route] ?? score.route}</p>}
        {score.positives.length > 0 && <p className="text-muted">Good signs: {score.positives.join(", ")}</p>}
        {score.negatives.length > 0 && <p className="text-muted">Warning signs: {score.negatives.join(", ")}</p>}
        <div className="flex gap-2 pt-1" role="group" aria-label="Was this a good lead?">
          <Button type="button" size="sm" variant={score.owner_label === "good" ? "default" : "outline"} aria-pressed={score.owner_label === "good"} disabled={label.isPending} onClick={() => pick("good")}>
            Good lead
          </Button>
          <Button type="button" size="sm" variant={score.owner_label === "waste" ? "default" : "outline"} aria-pressed={score.owner_label === "waste"} disabled={label.isPending} onClick={() => pick("waste")}>
            Waste of time
          </Button>
        </div>
      </div>
    </section>
  )
}

export function DetailsPanel({ thread }: { thread: ThreadDetail }) {
  const approval = currentLead(thread.approvals)
  const lead = approval ? parseLead(approval.payload) : null
  const preferred = thread.preferred_contact ?? lead?.preferred
  return (
    <div>
      <div className="flex flex-col items-center gap-2 border-b px-4 py-6 text-center">
        <ContactAvatar seed={thread.id} className="size-14" />
        <p className="max-w-full break-words font-semibold">{thread.contact_name || "Visitor"}</p>
      </div>
      <Section
        title="Contact"
        empty="No contact details shared yet."
        rows={[
          ["Email", thread.contact_email && <a className="underline-offset-2 hover:underline" href={`mailto:${thread.contact_email}`}>{thread.contact_email}</a>],
          ["Phone", thread.contact_phone && <a className="underline-offset-2 hover:underline" href={`tel:${thread.contact_phone}`}>{thread.contact_phone}</a>],
          ["Prefers", preferred ? (CONTACT_LABELS[preferred] ?? preferred) : null],
          ["Agreed on", thread.contact_consent_at ? formatDateTime(thread.contact_consent_at) : null],
        ]}
      />
      <ScoreSection thread={thread} />
      <Section
        title="Lead"
        empty="No lead captured in this conversation yet."
        rows={
          lead && approval
            ? [
                ["Follow up", <Badge variant={followUpTone(approval.status)}>{followUpLabel(approval.status)}</Badge>],
                // The scorer's tier (Lead score above) replaces the one the chat agent guessed when it saved the lead.
                ["Score", lead.score && !thread.thread_scores ? <ScoreChip score={lead.score} /> : null],
                ["Needs", lead.needs],
                ["Location", lead.location],
                ["Timeline", lead.timeline],
                ["Wants a rep", lead.wantsRep ? "Yes" : "No"],
                ["Note", lead.note],
              ]
            : []
        }
      />
      <Section
        title="Conversation"
        rows={[
          ["Status", <Badge variant={statusTone(thread.status)}>{statusLabel(thread.status)}</Badge>],
          ["Channel", channelLabel(thread.channel)],
          ["Started", formatDateTime(thread.created_at)],
        ]}
      />
    </div>
  )
}
