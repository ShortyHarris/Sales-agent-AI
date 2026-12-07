import { useState } from "react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { FormError } from "@/components/FormBits"
import { Archive, Check, RotateCcw } from "@/components/icons"
import { Button } from "@/components/ui/button"
import type { ThreadDetail } from "./useThread"
import { useMarkLeadDone, useSetThreadStatus } from "./useThreadActions"

export function ThreadActions({ thread }: { thread: ThreadDetail }) {
  const markDone = useMarkLeadDone()
  const setStatus = useSetThreadStatus()
  const [confirmClose, setConfirmClose] = useState(false)
  const pendingLead = thread.approvals.find((a) => a.kind === "lead" && a.status === "pending")
  const closed = thread.status === "closed"
  const statusText = closed ? "Reopen conversation" : "Close conversation"
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      <FormError error={markDone.error ?? setStatus.error} />
      {pendingLead && (
        <Button size="sm" aria-label="Mark lead done" disabled={markDone.isPending} onClick={() => markDone.mutate(pendingLead.id)}>
          <Check />
          <span className="sm:hidden">Done</span>
          <span className="hidden sm:inline">Mark lead done</span>
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        aria-label={statusText}
        title={statusText}
        disabled={setStatus.isPending}
        onClick={() => (closed ? setStatus.mutate({ threadId: thread.id, status: "open" }) : setConfirmClose(true))}
      >
        {closed ? <RotateCcw /> : <Archive />}
        <span className="hidden sm:inline">{closed ? "Reopen" : "Close"}</span>
      </Button>
      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Close this conversation?"
        description="Your agent stops answering this visitor here. If they write again, they are told someone from your team will reply, and replying from the dashboard is not possible yet."
        confirmLabel="Close conversation"
        danger={false}
        onConfirm={() => setStatus.mutate({ threadId: thread.id, status: "closed" })}
      />
    </div>
  )
}
