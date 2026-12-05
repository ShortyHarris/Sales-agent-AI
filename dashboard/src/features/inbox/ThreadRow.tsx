import { Link } from "react-router-dom"
import { ScoreChip } from "@/components/ScoreChip"
import { formatShortTime } from "@/lib/format"
import { currentLead, parseLead } from "@/lib/lead"
import { cn } from "@/lib/utils"
import type { ThreadListItem } from "./useThreads"

export function ThreadRow({ thread, selected }: { thread: ThreadListItem; selected: boolean }) {
  const lead = currentLead(thread.approvals)
  const last = thread.messages[0]
  return (
    <li>
      <Link to={`/inbox/${thread.id}`} aria-current={selected ? "page" : undefined} className={cn("block px-3 py-3 hover:bg-surface", selected && "bg-surface")}>
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{thread.contact_name || "Visitor"}</span>
          {lead && <ScoreChip score={parseLead(lead.payload).score} />}
          <span className="ml-auto shrink-0 text-xs text-muted">{formatShortTime(last?.created_at ?? thread.updated_at)}</span>
        </div>
        <p className="truncate text-muted">{last?.content ?? "No messages yet"}</p>
      </Link>
    </li>
  )
}
