import { ArrowLeft, PanelRight } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { DetailsPanel } from "./DetailsPanel"
import { statusLabel } from "./labels"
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
        empty={<EmptyState title="Conversation not found" hint="It may belong to another business. Pick one from the list." action={backToInbox} />}
      >
        {(thread) =>
          thread && (
            <div className="flex h-full min-h-0">
              <section className="flex min-w-0 flex-1 flex-col">
                <header className="flex items-center gap-2 border-b px-3 py-2">
                  <Button asChild variant="ghost" size="icon" className="md:hidden">
                    <Link to="/inbox" aria-label="Back to inbox">
                      <ArrowLeft />
                    </Link>
                  </Button>
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{thread.contact_name || "Visitor"}</h2>
                    <p className="text-xs text-muted">{statusLabel(thread.status)}</p>
                  </div>
                  <Button variant="outline" size="sm" className="ml-auto xl:hidden" onClick={() => setDetailsOpen(true)}>
                    <PanelRight />
                    Details
                  </Button>
                </header>
                <Transcript threadId={thread.id} />
              </section>
              <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l xl:block">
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
