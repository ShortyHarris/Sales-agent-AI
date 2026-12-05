import { CheckCircle2, CircleDashed } from "lucide-react"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { formatDateTime } from "@/lib/format"
import { useConnectionCheck } from "./useConnectionCheck"

export function ConnectionCheck() {
  const check = useConnectionCheck()
  return (
    <div className="space-y-2">
      <Button variant="outline" disabled={check.isFetching} onClick={() => void check.refetch()}>
        {check.isFetching ? "Checking" : "Check connection"}
      </Button>
      <div role="status">
        {check.data && (
          <p className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            Chats are arriving. Last website chat activity: {formatDateTime(check.data)}.
          </p>
        )}
        {check.data === null && (
          <p className="flex items-center gap-2 text-muted">
            <CircleDashed className="size-4 shrink-0" />
            No chats yet. Open your website, open the widget, then check again.
          </p>
        )}
      </div>
      <FormError error={check.error} />
    </div>
  )
}
