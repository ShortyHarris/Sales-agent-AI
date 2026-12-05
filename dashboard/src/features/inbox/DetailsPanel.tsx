import type { ReactNode } from "react"
import { ScoreChip } from "@/components/ScoreChip"
import { formatDateTime } from "@/lib/format"
import { CONTACT_LABELS, currentLead, parseLead } from "@/lib/lead"
import { channelLabel, followUpLabel, statusLabel } from "./labels"
import { ThreadActions } from "./ThreadActions"
import type { ThreadDetail } from "./useThread"

function Section({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  return (
    <section className="border-b p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <dl className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[96px_1fr] gap-2 text-[13px]">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 break-words">{value || <span className="text-muted">Not given</span>}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function DetailsPanel({ thread }: { thread: ThreadDetail }) {
  const approval = currentLead(thread.approvals)
  const lead = approval ? parseLead(approval.payload) : null
  const preferred = thread.preferred_contact ?? lead?.preferred
  return (
    <div>
      <ThreadActions thread={thread} />
      <Section
        title="Contact"
        rows={[
          ["Name", thread.contact_name],
          ["Email", thread.contact_email],
          ["Phone", thread.contact_phone],
          ["Prefers", preferred ? (CONTACT_LABELS[preferred] ?? preferred) : null],
          ["Consent", thread.contact_consent_at ? formatDateTime(thread.contact_consent_at) : null],
        ]}
      />
      {lead && approval ? (
        <Section
          title="Lead"
          rows={[
            ["Follow up", followUpLabel(approval.status)],
            ["Score", lead.score ? <ScoreChip score={lead.score} /> : null],
            ["Needs", lead.needs],
            ["Location", lead.location],
            ["Timeline", lead.timeline],
            ["Wants a rep", lead.wantsRep ? "Yes" : "No"],
            ["Note", lead.note],
          ]}
        />
      ) : (
        <p className="border-b p-4 text-[13px] text-muted">No lead captured in this conversation yet.</p>
      )}
      <Section
        title="Conversation"
        rows={[
          ["Status", statusLabel(thread.status)],
          ["Channel", channelLabel(thread.channel)],
          ["Created", formatDateTime(thread.created_at)],
        ]}
      />
    </div>
  )
}
