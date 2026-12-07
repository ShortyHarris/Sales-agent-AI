// What the owner has to do about this chat, with the way to do it.
import { ContactButton } from "@/components/ContactButton"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { contactAction } from "@/lib/contact"
import { parseLead } from "@/lib/lead"
import type { ThreadDetail } from "./useThread"
import { useSetThreadStatus } from "./useThreadActions"

export function FollowUpBar({ thread }: { thread: ThreadDetail }) {
  const setStatus = useSetThreadStatus()
  const pending = thread.approvals.find((a) => a.kind === "lead" && a.status === "pending")
  const escalated = thread.status === "escalated"
  if (!pending && !escalated) return null
  const lead = pending ? parseLead(pending.payload) : null
  const action = contactAction({
    preferred: thread.preferred_contact ?? lead?.preferred,
    email: thread.contact_email ?? lead?.email,
    phone: thread.contact_phone ?? lead?.phone,
  })
  const detail = lead?.needs ?? lead?.note ?? thread.thread_scores?.reason
  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-sky/40 px-4 py-2.5">
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-[13px] font-semibold">{escalated ? "Passed to you" : "Follow up with this lead"}</p>
        <p className="truncate text-[13px] text-muted">{detail ?? (action ? "Get in touch while they are still interested." : "No contact details shared yet.")}</p>
      </div>
      <FormError error={setStatus.error} />
      {escalated && (
        <Button size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ threadId: thread.id, status: "open" })}>
          Mark handled
        </Button>
      )}
      {action && <ContactButton action={action} name={thread.contact_name || "visitor"} variant="default" />}
    </div>
  )
}
