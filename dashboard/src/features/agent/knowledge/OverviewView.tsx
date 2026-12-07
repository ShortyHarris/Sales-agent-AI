import { Check, ChevronDown, ChevronRight, Circle, CircleDot, Sparkles } from "@/components/icons"
import { useState } from "react"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { Ring, timeAgo } from "./bits"
import type { AddRequest } from "./AddSheet"
import {
  BUSINESS_TOPICS,
  PRODUCT_TOPICS,
  computeReadiness,
  isBusy,
  coveringDocs,
  nextGainSentence,
  scopeCoverage,
  topicState,
  type Doc,
  type ExamQuestion,
  type Gap,
  type Product,
  type Topic,
} from "./model"
import type { Tables } from "@/types/db"

type Props = {
  docs: Doc[]
  scope: string
  products: Product[]
  gaps: Gap[]
  exam: ExamQuestion[]
  activity: { data: Tables<"kb_activity">[] | undefined; error: unknown; refetch: () => unknown }
  onAdd: (r: Omit<AddRequest, "nonce">) => void
  onScope: (scope: string) => void
  onReview: (documentId: string) => void
  onView: (view: "sources" | "suggestions", params?: Record<string, string>) => void
  onPreview: (d: Doc) => void
  onTry: (tab?: "chat" | "exam") => void
}

export function OverviewView(p: Props) {
  const active = p.products.filter((x) => x.active)
  const r = computeReadiness(p.docs, p.products, p.gaps, p.exam)
  const roots = p.docs.filter((d) => !d.parent_id)
  const facts = roots.reduce((n, d) => n + d.chunk_count, 0)
  const working = p.docs.filter(isBusy)

  function runNext() {
    const n = r.next
    if (n.action === "review_pages" && n.docId) p.onReview(n.docId)
    else if (n.action === "review") p.onView("sources", { status: "attention" })
    else if (n.action === "website") p.onAdd({ tab: "website", productId: null })
    else if (n.action === "topic") p.onAdd({ tab: "template", topic: n.topic, productId: n.productId ?? null })
    else if (n.action === "suggestion") p.onView("suggestions")
    else p.onTry("exam")
  }

  return (
    <div className="space-y-4">
      {working.length > 0 && (
        <p role="status" className="flex items-center gap-2 text-[13px] text-muted">
          <span aria-hidden className="size-1.5 rounded-full bg-ink motion-safe:animate-pulse" />
          Your agent is learning {working.length} item{working.length === 1 ? "" : "s"}. You can keep working.
        </p>
      )}

      <Card className="p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center gap-1.5">
            <Ring value={r.score / 100} size={96} stroke={8}>
              <span className="font-display text-xl font-medium tabular-nums" aria-label={`${r.score} percent ready`}>{r.score}%</span>
            </Ring>
            <p className="text-[13px] font-medium">{r.level.label}</p>
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-base">{nextGainSentence(r)}</p>
            <Button onClick={runNext}><Sparkles /> {r.next.label}</Button>
            <p className="text-[13px] text-muted tabular-nums">
              {roots.length} source{roots.length === 1 ? "" : "s"} · {facts} fact{facts === 1 ? "" : "s"} learned
            </p>
          </div>
        </div>
      </Card>

      <Checklist {...p} active={active} />

      <Card>
        <CardHeader title="Recent activity" />
        <QueryView
          query={p.activity}
          isEmpty={(d) => d.length === 0}
          rows={3}
          skeleton={<div className="space-y-2 p-4"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-4 w-2/5" /></div>}
          empty={<EmptyState title="No activity yet" hint="Each time your agent learns or updates something, it is noted here." />}
        >
          {(items) => (
            <ul className="divide-y">
              {items.slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-baseline gap-3 px-4 py-2.5">
                  <span className="line-clamp-3 min-w-0 flex-1 break-words">{a.message}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">{timeAgo(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Card>
    </div>
  )
}

function Checklist({ docs, active, onAdd, onPreview, scope: filter }: Props & { active: Product[] }) {
  const groups = [{ scope: null as string | null, name: "Your business", topics: BUSINESS_TOPICS, product: undefined as Product | undefined }, ...active.map((x) => ({ scope: x.id, name: x.name, topics: PRODUCT_TOPICS, product: x }))].filter((g) => filter === "all" || (filter === "business" ? g.scope === null : g.scope === filter))
  const done = groups.reduce((n, g) => n + g.topics.filter((t) => topicState(docs, g.scope, t.key, g.product) === "done").length, 0)
  const total = groups.reduce((n, g) => n + g.topics.length, 0)
  const complete = total > 0 && done === total
  const [open, setOpen] = useState(false)
  const summary = `${done} of ${total} topics covered`
  const bar = (
    <div className="h-1 overflow-hidden rounded-full bg-line" aria-hidden>
      <div className="h-full bg-accent transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </div>
  )
  // Product groups start collapsed, except the first one that still has work to do.
  const firstIncomplete = groups.find((g) => g.scope && g.topics.some((t) => topicState(docs, g.scope, t.key, g.product) !== "done"))?.scope

  return (
    <Card>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-[inherit] px-4 py-3 text-left transition-colors duration-150 -outline-offset-2 hover:bg-surface active:bg-surface">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="type-subtitle">Teach your agent</h2>
            {complete && <span className="inline-flex items-center gap-1 rounded-md bg-surface px-1.5 py-0.5 text-xs text-emerald-700 duration-300 animate-in zoom-in-90 motion-reduce:animate-none"><Check className="size-3" /> Fully trained</span>}
          </div>
          <p className="text-[13px] text-muted tabular-nums">{summary}</p>
          <div className="mt-2">{bar}</div>
        </div>
        <ChevronRight className="size-4 text-muted" aria-hidden />
      </button>
      <Dialog title="Teach your agent" description={summary} open={open} onOpenChange={setOpen}>
        {bar}
        {/* Adding and previewing open their own panel, so this one closes first. */}
        <div className="-mx-5 -mb-5 mt-4 divide-y border-t">
          {groups.map((g) => (
            <Group key={g.scope ?? "business"} name={g.name} scope={g.scope} product={g.product} topics={g.topics} docs={docs} defaultOpen={g.scope === null || g.scope === firstIncomplete} onAdd={(r) => { setOpen(false); onAdd(r) }} onPreview={(d) => { setOpen(false); onPreview(d) }} />
          ))}
        </div>
      </Dialog>
    </Card>
  )
}

function Group({ name, scope, product, topics, docs, defaultOpen, onAdd, onPreview }: { name: string; scope: string | null; product?: Product; topics: Topic[]; docs: Doc[]; defaultOpen: boolean; onAdd: Props["onAdd"]; onPreview: Props["onPreview"] }) {
  const [open, setOpen] = useState(defaultOpen)
  const cov = scopeCoverage(docs, scope, product)
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-5 py-3 text-left transition-colors duration-150 -outline-offset-2 hover:bg-surface active:bg-surface">
        <span className="font-medium">{name}</span>
        <span className="flex items-center gap-2 text-xs tabular-nums text-muted">{Math.round(cov.done)} of {cov.total}<ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden /></span>
      </button>
      {open && (
        <ul className="pb-2">
          {topics.map((t) => {
            const state = topicState(docs, scope, t.key, product)
            const covering = coveringDocs(docs, scope, t.key)
            const Icon = state === "done" ? Check : state === "partial" ? CircleDot : Circle
            return (
              <li key={t.key} className="flex items-start gap-3 px-5 py-2">
                <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", state === "done" ? "text-emerald-700" : state === "partial" ? "text-warning" : "text-muted")} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {t.title}
                    <span className="sr-only">: {state === "done" ? "done" : state === "partial" ? "partly done" : "not done"}</span>
                  </p>
                  <p className="text-[13px] text-muted">{state === "partial" ? "Added, but it is very short. More detail helps." : t.why}</p>
                  {covering.length > 0 && (
                    <ul className="mt-1 flex flex-wrap gap-1">
                      {covering.slice(0, 3).map((d) => (
                        <li key={d.id}>
                          <button type="button" onClick={() => onPreview(d)} className="max-w-[12rem] truncate rounded-md bg-surface px-1.5 py-0.5 text-xs text-muted transition-[transform,background-color,color,border-color] duration-150 ease-out motion-safe:active:scale-[0.97] hover:text-ink">{d.title}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {state !== "done" && (
                  <Button size="sm" variant="outline" onClick={() => onAdd({ tab: "template", topic: t.key, productId: scope })}>Add</Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
