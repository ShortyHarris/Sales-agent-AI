import { Check } from "lucide-react"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import type { ThreadDetail } from "./useThread"
import { useMarkLeadDone, useSetThreadStatus } from "./useThreadActions"

export function ThreadActions({ thread }: { thread: ThreadDetail }) {
  const markDone = useMarkLeadDone()
  const setStatus = useSetThreadStatus()
  const pendingLead = thread.approvals.find((a) => a.kind === "lead" && a.status === "pending")
  const closed = thread.status === "closed"
  return (
    <div className="space-y-2 border-b p-4">
      {pendingLead && (
        <Button className="w-full" disabled={markDone.isPending} onClick={() => markDone.mutate(pendingLead.id)}>
          <Check />
          Mark lead done
        </Button>
      )}
      <Button
        variant="outline"
        className="w-full"
        disabled={setStatus.isPending}
        onClick={() => setStatus.mutate({ threadId: thread.id, status: closed ? "open" : "closed" })}
      >
        {closed ? "Reopen conversation" : "Close conversation"}
      </Button>
      <FormError error={markDone.error ?? setStatus.error} />
    </div>
  )
}
