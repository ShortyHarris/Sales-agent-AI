import { brand } from "@/config/brand"
import { formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Tables } from "@/types/db"
import { ContactAvatar } from "./ContactAvatar"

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
  const team = message.role === "human"
  return (
    <li className={cn("flex items-end gap-2", !visitor && "flex-row-reverse", first && "pt-3")}>
      {/* One avatar per group, beside its last message; the space is kept so bubbles line up. */}
      <span aria-hidden className={cn("size-7 shrink-0", last && "mb-5")}>
        {last &&
          (visitor ? (
            <ContactAvatar seed={message.thread_id} className="size-7" />
          ) : team ? (
            <span className="flex size-7 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">T</span>
          ) : (
            <span className="flex size-7 items-center justify-center rounded-full border bg-panel">
              <img src={brand.logo} alt="" className="size-4" />
            </span>
          ))}
      </span>
      <div className={cn("flex min-w-0 max-w-[85%] flex-col gap-1 sm:max-w-[72%]", visitor ? "items-start" : "items-end")}>
        <div
          className={cn(
            "whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 leading-relaxed",
            visitor ? "bg-[#f3f4f6] text-ink" : team ? "bg-ink text-white" : "bg-brand text-white",
            last && (visitor ? "rounded-bl-md" : "rounded-br-md"),
          )}
        >
          {message.content}
        </div>
        {last && (
          <p className="px-1 text-xs leading-4 text-muted">
            {senderLabel(message)} · <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
          </p>
        )}
      </div>
    </li>
  )
}
