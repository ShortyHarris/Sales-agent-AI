import { useEffect, useRef } from "react"
import { EmptyState, QueryView } from "@/components/states"
import { MessageBubble } from "./MessageBubble"
import { useMessages } from "./useThread"

export function Transcript({ threadId }: { threadId: string }) {
  const query = useMessages(threadId)
  const scroller = useRef<HTMLDivElement>(null)
  const count = query.data?.length

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [count])

  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
      <QueryView
        query={query}
        rows={5}
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState title="No messages yet" hint="Messages appear here as the visitor chats." />}
      >
        {(messages) => (
          <ul className="space-y-3 p-4">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </ul>
        )}
      </QueryView>
    </div>
  )
}
