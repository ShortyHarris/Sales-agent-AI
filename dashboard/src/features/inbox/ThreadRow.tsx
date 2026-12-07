import { Link } from "react-router-dom"
import { ScoreChip } from "@/components/ScoreChip"
import { Badge } from "@/components/ui/badge"
import { formatShortTime } from "@/lib/format"
import { currentLead, parseLead } from "@/lib/lead"
import { cn } from "@/lib/utils"
import { ChannelTag } from "./ChannelTag"
import { statusLabel } from "./labels"
import type { ThreadListItem } from "./useThreads"

export function ThreadRow({ thread, selected }: { thread: ThreadListItem; selected: boolean }) {
  const lead = currentLead(thread.approvals)
  const scored = thread.thread_scores?.tier
  const score = (scored === "hot" || scored === "warm" || scored === "cold" ? scored : undefined) ?? (lead ? parseLead(lead.payload).score : undefined)
  const flagged = thread.status === "escalated" || thread.status === "closed"
  const last = thread.messages[0]
  return (
    <li>
      <Link
        to={`/inbox/${thread.id}`}
        aria-current={selected ? "page" : undefined}
        className={cn("block rounded-lg px-2.5 py-2.5 -outline-offset-2 active:bg-surface", selected ? "bg-surface" : "hover:bg-panel")}
      >
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="truncate font-medium">{thread.contact_name || "Visitor"}</span>
            <ChannelTag channel={thread.channel} className="self-center" />
            <span className="ml-auto shrink-0 text-xs tabular-nums text-muted">{formatShortTime(last?.created_at ?? thread.updated_at)}</span>
          </div>
          <p className="truncate text-[13px] text-muted">
            {last && last.role !== "user" && <span className="text-ink/70">{last.role === "human" ? "Team: " : "Agent: "}</span>}
            {last?.content ?? "No messages yet"}
          </p>
          {thread.thread_scores?.reason && <p className="mt-0.5 truncate text-xs text-muted">{thread.thread_scores.reason}</p>}
          {(score || flagged) && (
            <div className="mt-1.5 flex gap-1.5">
              <ScoreChip score={score} />
              {flagged && <Badge variant="outline" className={cn("border-line", thread.status === "escalated" && "text-warning")}>{statusLabel(thread.status)}</Badge>}
            </div>
          )}
        </div>
      </Link>
    </li>
  )
}
