import { Archive, Check, RotateCcw } from "lucide-react"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import type { ThreadDetail } from "./useThread"
import { useMarkLeadDone, useSetThreadStatus } from "./useThreadActions"

export function ThreadActions({ thread }: { thread: ThreadDetail }) {
  const markDone = useMarkLeadDone()
  const setStatus = useSetThreadStatus()
  const pendingLead = thread.approvals.find((a) => a.kind === "lead" && a.status === "pending")
  const closed = thread.status === "closed"
  const statusText = closed ? "Reopen conversation" : "Close conversation"
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      <FormError error={markDone.error ?? setStatus.error} />
      {pendingLead && (
        <Button size="sm" aria-label="Mark lead done" disabled={markDone.isPending} onClick={() => markDone.mutate(pendingLead.id)}>
          <Check />
          <span className="hidden sm:inline">Mark lead done</span>
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        aria-label={statusText}
        title={statusText}
        disabled={setStatus.isPending}
        onClick={() => setStatus.mutate({ threadId: thread.id, status: closed ? "open" : "closed" })}
      >
        {closed ? <RotateCcw /> : <Archive />}
        <span className="hidden sm:inline">{closed ? "Reopen" : "Close"}</span>
      </Button>
    </div>
  )
}
