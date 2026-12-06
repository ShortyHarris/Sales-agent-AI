import { useState } from "react"
import { Link } from "react-router-dom"
import { FormError } from "@/components/FormBits"
import { FormRow } from "@/components/FormLayout"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import { formatDate } from "@/lib/format"
import type { Tables } from "@/types/db"
import { QaForm } from "./knowledgeForms"
import { useKbGaps, useResolveGap } from "./useKbGaps"

export function GapsTab() {
  const query = useKbGaps()
  const resolve = useResolveGap()
  // The gap outlives `open`, so the form stays put while the dialog animates out.
  const [answering, setAnswering] = useState<Tables<"kb_gaps"> | null>(null)
  const [open, setOpen] = useState(false)

  return (
    <div className="max-w-[960px]">
      <FormRow title="Unanswered questions" hint="Answer one to turn it into knowledge.">
        <FormError error={resolve.error} />
        <Card>
          <QueryView
            query={query}
            isEmpty={(d) => d.length === 0}
            empty={
              <EmptyState
                title="Nothing unanswered"
                hint="Ask your agent something hard to see what it is missing."
                action={
                  <Button asChild size="sm" variant="outline">
                    <Link to="/agent/test">Test the agent</Link>
                  </Button>
                }
              />
            }
          >
            {(gaps) => (
              <ul className="divide-y">
                {gaps.map((gap) => (
                  <li key={gap.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1 basis-60">
                      <p className="break-words font-medium">{gap.question}</p>
                      <p className="truncate text-xs text-muted">
                        {formatDate(gap.created_at)}
                        {gap.page_url ? ` · ${gap.page_url}` : ""}
                      </p>
                    </div>
                    <Button size="sm" onClick={() => {
                        setAnswering(gap)
                        setOpen(true)
                      }}>
                      Add answer
                    </Button>
                    <Button size="sm" variant="ghost" disabled={resolve.isPending} onClick={() => resolve.mutate(gap.id)}>
                      Dismiss
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Card>
      </FormRow>
      <Dialog title="Add answer" open={open} onOpenChange={setOpen}>
        {answering && (
          <QaForm
            key={answering.id}
            initialQuestion={answering.question}
            onAdded={async () => {
              await resolve.mutateAsync(answering.id)
              setOpen(false)
            }}
          />
        )}
      </Dialog>
    </div>
  )
}
