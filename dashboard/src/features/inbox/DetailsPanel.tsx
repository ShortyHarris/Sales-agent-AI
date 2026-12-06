import type { ReactNode } from "react"
import { ScoreChip } from "@/components/ScoreChip"
import { formatDateTime } from "@/lib/format"
import { CONTACT_LABELS, currentLead, parseLead } from "@/lib/lead"
import { ContactAvatar } from "./ContactAvatar"
import { channelLabel, followUpLabel, statusLabel } from "./labels"
import type { ThreadDetail } from "./useThread"

/** Lists only the rows that have a value, so unknown fields do not bury the known ones. */
function Section({ title, rows, empty }: { title: string; rows: [string, ReactNode][]; empty?: string }) {
  const known = rows.filter(([, value]) => value)
  return (
    <section className="border-b p-4 last:border-b-0">
      <h3 className="mb-2.5 text-[13px] font-semibold">{title}</h3>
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
          ["Consent", thread.contact_consent_at ? formatDateTime(thread.contact_consent_at) : null],
        ]}
      />
      <Section
        title="Lead"
        empty="No lead captured in this conversation yet."
        rows={
          lead && approval
            ? [
                ["Follow up", followUpLabel(approval.status)],
                ["Score", lead.score ? <ScoreChip score={lead.score} /> : null],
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
          ["Status", statusLabel(thread.status)],
          ["Channel", channelLabel(thread.channel)],
          ["Started", formatDateTime(thread.created_at)],
        ]}
      />
    </div>
  )
}
