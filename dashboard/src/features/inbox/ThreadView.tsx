import { ArrowLeft, PanelRight, Search } from "@/components/icons"
import { useState } from "react"
import { Link } from "react-router-dom"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { DetailsPanel } from "./DetailsPanel"
import { FollowUpBar } from "./FollowUpBar"
import { StatusLine } from "./StatusLine"
import { ThreadActions } from "./ThreadActions"
import { Transcript } from "./Transcript"
import { useThread } from "./useThread"

const backToInbox = (
  <Button asChild size="sm" variant="outline">
    <Link to="/inbox">Back to inbox</Link>
  </Button>
)

export function ThreadView({ threadId }: { threadId: string }) {
  const query = useThread(threadId)
  const [detailsOpen, setDetailsOpen] = useState(false)
  return (
    <div className="h-full min-w-0 flex-1">
      <QueryView
        query={query}
        isEmpty={(t) => t === null}
        empty={<EmptyState icon={Search} title="Conversation not found" hint="It may belong to another business. Pick one from the list." action={backToInbox} />}
      >
        {(thread) =>
          thread && (
            <div className="flex h-full min-h-0">
              <section className="flex min-w-0 flex-1 flex-col">
                <header className="flex min-h-[60px] items-center gap-3 border-b px-3 py-2">
                  <Button asChild variant="ghost" size="icon" className="md:hidden">
                    <Link to="/inbox" aria-label="Back to inbox">
                      <ArrowLeft />
                    </Link>
                  </Button>
                  <div className="min-w-0 flex-1 md:pl-1">
                    <h2 className="type-title truncate">{thread.contact_name || "Visitor"}</h2>
                    <StatusLine status={thread.status} channel={thread.channel} />
                  </div>
                  <ThreadActions thread={thread} />
                  <Button variant="outline" size="sm" aria-label="Details" className="xl:hidden" onClick={() => setDetailsOpen(true)}>
                    <PanelRight />
                    <span className="hidden sm:inline">Details</span>
                  </Button>
                </header>
                <FollowUpBar thread={thread} />
                <Transcript threadId={thread.id} />
              </section>
              <aside className="hidden w-[360px] shrink-0 overflow-y-auto border-l xl:block 2xl:w-[400px]">
                <DetailsPanel thread={thread} />
              </aside>
              <Dialog side="right" title="Details" open={detailsOpen} onOpenChange={setDetailsOpen}>
                <DetailsPanel thread={thread} />
              </Dialog>
            </div>
          )
        }
      </QueryView>
    </div>
  )
}
