import { RotateCcw } from "@/components/icons"
import { QueryView, EmptyState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { StatusBadge, scopeName } from "./bits"
import { useChunks, useRelearn } from "./hooks"
import { docWarnings, type Doc, type Product, isBusy } from "./model"

const NOTES: Record<string, string> = {
  too_short: "Very short. More detail gives better answers.",
  mostly_navigation: "Mostly navigation text.",
  low_sales_value: "Not very useful for selling.",
}
const noteOf = (w: string) => (w.startsWith("duplicate_of") ? "Looks like another source you already added." : (NOTES[w] ?? null))

export function PreviewDrawer({ doc, products, onClose }: { doc: Doc | null; products: Product[]; onClose: () => void }) {
  const chunks = useChunks(doc?.id ?? null)
  const relearn = useRelearn()
  const notes = doc ? docWarnings(doc).map(noteOf).filter((n): n is string => Boolean(n)) : []
  return (
    <Dialog title="What your agent learned" open={Boolean(doc)} onOpenChange={(o) => !o && onClose()} side="right" className="w-full sm:w-[560px]">
      {doc && (
        <div className="space-y-4 p-5 pt-10">
          <header className="space-y-2">
            <h2 className="break-words type-heading">{doc.title}</h2>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <StatusBadge doc={doc} />
              <span>{scopeName(doc.product_id, products)}</span>
              <span className="tabular-nums">{doc.chunk_count} facts learned</span>
            </div>
            {notes.map((n) => (
              <p key={n} className="text-[13px] text-warning">{n}</p>
            ))}
            <Button size="sm" variant="outline" disabled={relearn.isPending} onClick={() => relearn.mutate([doc])}>
              <RotateCcw /> Learn again
            </Button>
          </header>
          <QueryView query={chunks} isEmpty={(d) => d.length === 0} empty={
              isBusy(doc) ? (
                <EmptyState title="Still reading" hint="Facts appear here once your agent has finished." />
              ) : (
                <EmptyState title="No facts learned" hint="Try Learn again above. If it stays empty, add the text yourself." />
              )
            }>
            {(rows) => (
              <ol className="space-y-2">
                {rows.map((c, i) => (
                  <li key={c.id} className="rounded-xl border p-3">
                    <p className="mb-1 text-xs tabular-nums text-muted">Fact {i + 1}</p>
                    <p className="whitespace-pre-wrap break-words text-[13px]">{c.content}</p>
                  </li>
                ))}
              </ol>
            )}
          </QueryView>
        </div>
      )}
    </Dialog>
  )
}
