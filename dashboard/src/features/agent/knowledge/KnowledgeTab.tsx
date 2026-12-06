import { MessageCircle, Plus } from "lucide-react"
import { useCallback, useState, type DragEvent } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useProducts } from "../useProducts"
import { AddSheet, type AddRequest } from "./AddSheet"
import { Chip } from "./bits"
import { useActivity, useAllGaps, useDocs, useExamQuestions } from "./hooks"
import { LocalMigration } from "./LocalMigration"
import type { Doc } from "./model"
import { OverviewView } from "./OverviewView"
import { PreviewDrawer } from "./PreviewDrawer"
import { ReviewPagesDialog } from "./ReviewPagesDialog"
import { SourcesView } from "./SourcesView"
import { SuggestionsView } from "./SuggestionsView"
import { TryItDrawer } from "./TryItDrawer"

const VIEWS = [
  { id: "overview", label: "Overview" },
  { id: "sources", label: "Sources" },
  { id: "suggestions", label: "Suggestions" },
] as const
type View = (typeof VIEWS)[number]["id"]

export function KnowledgeTab() {
  const [params, setParams] = useSearchParams()
  const view: View = VIEWS.some((v) => v.id === params.get("view")) ? (params.get("view") as View) : "overview"
  const scope = params.get("product") ?? "all"

  const docsQ = useDocs()
  const gapsQ = useAllGaps()
  const examQ = useExamQuestions()
  const activityQ = useActivity()
  const productsQ = useProducts()
  const docs = docsQ.data ?? []
  const products = productsQ.data ?? []
  const active = products.filter((p) => p.active)

  const patchParams = useCallback(
    (changes: Record<string, string | null>) =>
      setParams((p) => {
        const n = new URLSearchParams(p)
        for (const [k, v] of Object.entries(changes)) {
          if (v === null) n.delete(k)
          else n.set(k, v)
        }
        return n
      }),
    [setParams],
  )

  const [addOpen, setAddOpen] = useState(false)
  const [request, setRequest] = useState<AddRequest>({ nonce: 0 })
  const openAdd = useCallback((r: Omit<AddRequest, "nonce"> = {}) => {
    setRequest((prev) => ({ productId: scope === "all" || scope === "business" ? null : scope, ...r, nonce: prev.nonce + 1 }))
    setAddOpen(true)
  }, [scope])

  const [preview, setPreview] = useState<Doc | null>(null)
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [tryOpen, setTryOpen] = useState(false)
  const [tryTab, setTryTab] = useState<"chat" | "exam">("chat")
  const [dragging, setDragging] = useState(false)

  const openTry = (tab: "chat" | "exam" = "chat") => { setTryTab(tab); setTryOpen(true) }
  const goView = (v: View, extra: Record<string, string> = {}) => patchParams({ view: v === "overview" ? null : v, status: null, ...extra })

  const onDrop = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return
    e.preventDefault()
    setDragging(false)
    openAdd({ tab: "upload", files: [...e.dataTransfer.files] })
  }
  const openGaps = (gapsQ.data ?? []).filter((g) => g.status === "open").length

  return (
    <div
      className="relative space-y-4"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true) } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false) }}
      onDrop={onDrop}
    >
      {dragging && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-ink bg-canvas/80 text-base font-medium">
          Drop files to teach your agent
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Knowledge views" className="inline-flex rounded-lg border p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={view === v.id}
              onClick={() => goView(v.id)}
              className={cn("min-h-9 rounded-md px-3 text-[13px] font-medium transition-colors duration-150", view === v.id ? "bg-surface text-ink" : "text-muted hover:text-ink")}
            >
              {v.label}
              {v.id === "suggestions" && openGaps > 0 && <span className="ml-1.5 rounded bg-canvas px-1.5 py-0.5 text-[11px] tabular-nums">{openGaps}</span>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => openTry()}><MessageCircle /> Ask your agent</Button>
          <Button onClick={() => openAdd()}><Plus /> Add knowledge</Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by product">
        <Chip active={scope === "all"} onClick={() => patchParams({ product: null })}>All</Chip>
        <Chip active={scope === "business"} onClick={() => patchParams({ product: "business" })}>Whole business</Chip>
        {active.map((p) => (
          <Chip key={p.id} active={scope === p.id} onClick={() => patchParams({ product: p.id })}>{p.name}</Chip>
        ))}
      </div>

      <LocalMigration docs={docs} />

      {view === "overview" && (
        <OverviewView
          docs={docs}
          scope={scope}
          products={products}
          gaps={gapsQ.data ?? []}
          exam={examQ.data ?? []}
          activity={activityQ}
          onAdd={openAdd}
          onScope={(s) => patchParams({ product: s === "all" ? null : s, view: "sources" })}
          onView={(v, extra) => goView(v, extra)}
          onPreview={setPreview}
          onTry={openTry}
        />
      )}
      {view === "sources" && (
        <SourcesView
          query={docsQ}
          products={products}
          scope={scope}
          onPreview={setPreview}
          onReview={(d) => setReviewId(d.id)}
          onAdd={(tab) => openAdd({ tab })}
        />
      )}
      {view === "suggestions" && <SuggestionsView query={gapsQ} products={products} scope={scope} />}

      <AddSheet
        key={request.nonce}
        open={addOpen}
        onOpenChange={setAddOpen}
        request={request}
        products={products}
        onCrawlStarted={setReviewId}
      />
      <PreviewDrawer doc={preview} products={products} onClose={() => setPreview(null)} />
      <ReviewPagesDialog documentId={reviewId} docs={docs} onClose={() => setReviewId(null)} />
      <TryItDrawer
        open={tryOpen}
        tab={tryTab}
        onTab={setTryTab}
        onOpenChange={setTryOpen}
        productId={scope === "all" || scope === "business" ? null : scope}
        docs={docs}
        exam={examQ.data ?? []}
        onPreview={(d) => { setTryOpen(false); setPreview(d) }}
        onAdd={openAdd}
      />
    </div>
  )
}
