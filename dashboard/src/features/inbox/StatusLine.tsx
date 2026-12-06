import { cn } from "@/lib/utils"
import { channelLabel, statusLabel } from "./labels"

const DOT: Record<string, string> = { open: "bg-emerald-400", escalated: "bg-warning" }

export function StatusLine({ status, channel }: { status: string; channel: string }) {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted">
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", DOT[status] ?? "bg-muted")} />
      <span className="truncate">
        {statusLabel(status)} · {channelLabel(channel)}
      </span>
    </p>
  )
}
