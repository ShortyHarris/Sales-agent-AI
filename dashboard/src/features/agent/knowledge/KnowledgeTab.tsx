import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus } from "@/components/icons"
import { useCallback, useEffect, useState, type DragEvent } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useProducts } from "../useProducts"
import { AddCards } from "./AddCards"
import { AddSheet, type AddRequest } from "./AddSheet"
import { Chip } from "./bits"
import { useActivity, useAllGaps, useDocs, useExamQuestions } from "./hooks"
import { REVIEW_READY } from "./KnowledgeWatcher"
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

  // Website pages are found in the background. When they arrive, the review opens by itself,
  // but never on top of something else: it waits until the other panel is closed.
  const [readyReview, setReadyReview] = useState<string | null>(null)
  useEffect(() => {
    const onReady = (e: Event) => setReadyReview((e as CustomEvent<string>).detail)
    window.addEventListener(REVIEW_READY, onReady)
    return () => window.removeEventListener(REVIEW_READY, onReady)
  }, [])
  // "?add=website" (from the setup list) opens the add panel.
  const linkedAdd = params.get("add")
  useEffect(() => {
    if (!linkedAdd) return
    openAdd({ tab: "website" })
    patchParams({ add: null })
  }, [linkedAdd, openAdd, patchParams])
  // "?try=1" (from the Test page) opens the private practice chat.
  const linkedTry = params.get("try")
  useEffect(() => {
    if (!linkedTry) return
    setTryTab("chat")
    setTryOpen(true)
    patchParams({ try: null })
  }, [linkedTry, patchParams])
  const linkedReview = params.get("review")
  useEffect(() => {
    if (!linkedReview) return
    setReadyReview(linkedReview)
    patchParams({ review: null })
  }, [linkedReview, patchParams])
  const busyElsewhere = addOpen || tryOpen || preview !== null
  useEffect(() => {
    if (!readyReview || busyElsewhere) return
    if (reviewId && reviewId !== readyReview) return
    setReviewId(readyReview)
    setReadyReview(null)
  }, [readyReview, busyElsewhere, reviewId])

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
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false) }}
      onDrop={onDrop}
    >
      {dragging && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-ink bg-canvas/80 text-base font-medium">
          Drop files to teach your agent
        </div>
      )}

      {/* On a phone these would fill the screen; "Add knowledge" below does the same job there. */}
      <div className="hidden sm:block">
        <AddCards onAdd={(tab) => openAdd({ tab })} suggestions={openGaps} onSuggestions={() => goView("suggestions")} />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b">
        <Tabs value={view} onValueChange={(v) => goView(v as View)} className="self-end">
          <TabsList aria-label="Knowledge views" className="-mb-px gap-6 border-b-0">
            {VIEWS.map((v) => (
              <TabsTrigger key={v.id} value={v.id} className="mb-0 py-3">
                {v.label}
                {v.id === "suggestions" && openGaps > 0 && <span className="ml-1.5 rounded bg-surface px-1.5 py-0.5 text-xs tabular-nums">{openGaps}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="ml-auto flex gap-2 pb-2">
          <Button variant="outline" onClick={() => openTry()}>Ask your agent</Button>
          <Button onClick={() => openAdd()}><Plus /> Add knowledge</Button>
        </div>
      </div>

      {view !== "overview" && active.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by product">
          <Chip active={scope === "all"} onClick={() => patchParams({ product: null })}>All</Chip>
          <Chip active={scope === "business"} onClick={() => patchParams({ product: "business" })}>Whole business</Chip>
          {active.map((p) => (
            <Chip key={p.id} active={scope === p.id} onClick={() => patchParams({ product: p.id })}>{p.name}</Chip>
          ))}
        </div>
      )}

      <LocalMigration docs={docs} />

      {view === "overview" && (
        <OverviewView
          docs={docs}
          scope="all"
          products={products}
          gaps={gapsQ.data ?? []}
          exam={examQ.data ?? []}
          activity={activityQ}
          onAdd={openAdd}
          onScope={(s) => patchParams({ product: s === "all" ? null : s, view: "sources" })}
          onView={(v, extra) => goView(v, extra)}
          onPreview={setPreview}
          onReview={setReviewId}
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
