import { formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Tables } from "@/types/db"

export function senderLabel(message: Tables<"messages">) {
  if (message.role === "user") return "Visitor"
  if (message.role === "human") return "Team"
  return message.model === "page-nudge" ? "Page bubble" : "Agent"
}

/** The visitor sits on the left and your side on the right, as in a help desk. */
export function MessageBubble({ message, first, last }: { message: Tables<"messages">; first: boolean; last: boolean }) {
  if (message.role === "system") {
    return (
      <li className="mx-auto max-w-[80%] py-3 text-center text-xs text-muted">{message.content.replace(/^\((.*)\)$/s, "$1")}</li>
    )
  }
  const visitor = message.role === "user"
  return (
    <li className={cn("flex flex-col gap-1", visitor ? "items-start" : "items-end", first && "pt-3")}>
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 leading-relaxed sm:max-w-[75%]",
          visitor ? "bg-surface" : message.role === "human" ? "bg-accent text-accent-fg" : "border bg-panel",
          last && (visitor ? "rounded-bl-md" : "rounded-br-md"),
        )}
      >
        {message.content}
      </div>
      {last && (
        <p className="px-1 text-[11px] text-muted">
          {senderLabel(message)} · <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
        </p>
      )}
    </li>
  )
}
