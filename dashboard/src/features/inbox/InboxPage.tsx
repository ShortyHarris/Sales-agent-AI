import { useParams } from "react-router-dom"
import { EmptyState } from "@/components/states"
import { cn } from "@/lib/utils"
import { ThreadList } from "./ThreadList"
import { ThreadView } from "./ThreadView"

export function InboxPage() {
  const { threadId } = useParams()
  return (
    <div className="flex h-full min-h-0">
      <div className={cn("w-full shrink-0 border-r md:w-[320px]", threadId && "hidden md:block")}>
        <ThreadList selectedId={threadId} />
      </div>
      {threadId ? (
        <ThreadView key={threadId} threadId={threadId} />
      ) : (
        <div className="hidden flex-1 items-center justify-center md:flex">
          <EmptyState title="Select a conversation" hint="Pick one from the list to read the transcript." />
        </div>
      )}
    </div>
  )
}
