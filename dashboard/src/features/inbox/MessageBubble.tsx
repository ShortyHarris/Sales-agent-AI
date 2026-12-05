import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Tables } from "@/types/db"

export function MessageBubble({ message }: { message: Tables<"messages"> }) {
  if (message.role === "system") {
    return <li className="mx-auto max-w-[80%] text-center text-xs text-muted">{message.content}</li>
  }
  const visitor = message.role === "user"
  const label = message.role === "human" ? "Team" : message.model === "page-nudge" ? "Page bubble" : null
  return (
    <li className={cn("flex flex-col gap-1", visitor ? "items-end" : "items-start")}>
      {label && <span className="text-[11px] font-medium text-muted">{label}</span>}
      <div
        className={cn(
          "max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2",
          visitor ? "bg-accent text-accent-fg" : message.role === "human" ? "border bg-white" : "bg-surface",
        )}
      >
        {message.content}
      </div>
      <time dateTime={message.created_at} className="text-[11px] text-muted">
        {formatDateTime(message.created_at)}
      </time>
    </li>
  )
}
