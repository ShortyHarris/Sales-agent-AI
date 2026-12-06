import { Fragment, useLayoutEffect, useRef } from "react"
import { EmptyState, QueryView } from "@/components/states"
import { formatDate } from "@/lib/format"
import type { Tables } from "@/types/db"
import { MessageBubble, senderLabel } from "./MessageBubble"
import { useMessages } from "./useThread"

const GROUP_MS = 5 * 60_000

const sameDay = (a: Tables<"messages">, b: Tables<"messages">) => new Date(a.created_at).toDateString() === new Date(b.created_at).toDateString()

/** Messages from one sender, close together on one day, share a single caption. */
const grouped = (a: Tables<"messages"> | undefined, b: Tables<"messages"> | undefined) =>
  !!a && !!b && a.role !== "system" && b.role !== "system" && senderLabel(a) === senderLabel(b) && sameDay(a, b) && Date.parse(b.created_at) - Date.parse(a.created_at) < GROUP_MS

export function Transcript({ threadId }: { threadId: string }) {
  const query = useMessages(threadId)
  const scroller = useRef<HTMLDivElement>(null)
  const count = query.data?.length

  const atBottom = useRef(true)

  // Before paint, so the transcript never flashes at the top. Readers scrolled up stay put.
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && atBottom.current) el.scrollTop = el.scrollHeight
  }, [count])

  return (
    <div
      ref={scroller}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      onScroll={(e) => {
        const el = e.currentTarget
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      }}
    >
      <QueryView
        query={query}
        rows={5}
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState title="No messages yet" hint="Messages appear here as the visitor chats." />}
      >
        {(messages) => (
          <ul className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-end gap-1 p-4">
            {messages.map((m, i) => {
              const previous = messages[i - 1]
              return (
                <Fragment key={m.id}>
                  {(!previous || !sameDay(previous, m)) && (
                    <li className="flex items-center gap-3 pt-3 text-[11px] font-medium text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                      {formatDate(m.created_at)}
                    </li>
                  )}
                  <MessageBubble message={m} first={!grouped(previous, m)} last={!grouped(m, messages[i + 1])} />
                </Fragment>
              )
            })}
          </ul>
        )}
      </QueryView>
    </div>
  )
}
