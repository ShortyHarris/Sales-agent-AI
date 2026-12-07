import { Link, useParams } from "react-router-dom"
import { Inbox, MessageSquare } from "@/components/icons"
import { EmptyState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ThreadList } from "./ThreadList"
import { ThreadView } from "./ThreadView"
import { useHasConversations } from "./useHasConversations"

export function InboxPage() {
  const { threadId } = useParams()
  const hasAny = useHasConversations()
  return (
    <div className="flex h-full min-h-0">
      <div className={cn("w-full shrink-0 border-r md:w-[320px]", threadId && "hidden md:block")}>
        <ThreadList selectedId={threadId} />
      </div>
      {threadId ? (
        <ThreadView key={threadId} threadId={threadId} />
      ) : (
        <div className="hidden flex-1 items-center justify-center md:flex">
          {hasAny === true && <EmptyState icon={MessageSquare} title="Select a conversation" hint="Pick one from the list to read the transcript." />}
          {hasAny === false && (
            <EmptyState
              icon={Inbox}
              title="Your conversations will appear here"
              hint="Read each chat, see how likely the visitor is to buy, and step in when they need a person."
              action={
                <>
                  <Button asChild size="sm">
                    <Link to="/settings/install">Install widget</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/agent/test">Send a test message</Link>
                  </Button>
                </>
              }
            />
          )}
        </div>
      )}
    </div>
  )
}
