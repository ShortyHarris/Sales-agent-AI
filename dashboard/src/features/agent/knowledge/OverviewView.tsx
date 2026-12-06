import { Check, ChevronDown, Circle, CircleDot, Sparkles } from "lucide-react"
import { useState } from "react"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { Ring, scopeName, timeAgo } from "./bits"
import type { AddRequest } from "./AddSheet"
import {
  BUSINESS_TOPICS,
  PRODUCT_TOPICS,
  computeReadiness,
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
  onView: (view: "sources" | "suggestions", params?: Record<string, string>) => void
  onPreview: (d: Doc) => void
  onTry: (tab?: "chat" | "exam") => void
}

export function OverviewView(p: Props) {
  const active = p.products.filter((x) => x.active)
  const r = computeReadiness(p.docs, p.products, p.gaps, p.exam)

  function runNext() {
    const n = r.next
    if (n.action === "review") p.onView("sources", { status: "attention" })
    else if (n.action === "website") p.onAdd({ tab: "website", productId: null })
    else if (n.action === "topic") p.onAdd({ tab: "template", topic: n.topic, productId: n.productId ?? null })
    else if (n.action === "suggestion") p.onView("suggestions")
    else p.onTry("exam")
  }

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center gap-1.5">
            <Ring value={r.score / 100} size={112} stroke={9}>
              <span className="font-display text-2xl font-semibold tabular-nums" aria-label={`${r.score} percent ready`}>{r.score}%</span>
            </Ring>
            <p className="text-[13px] font-medium">{r.level.label}</p>
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-base">{nextGainSentence(r)}</p>
            <Button onClick={runNext}><Sparkles /> {r.next.label}</Button>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
          <Stat label="Sources" value={p.docs.filter((d) => !d.parent_id).length} />
          <Stat label="Facts learned" value={p.docs.filter((d) => !d.parent_id).reduce((n, d) => n + d.chunk_count, 0)} />
          <Stat label="Open suggestions" value={r.suggestionsOpen} />
          <Stat label="Exam score" value={r.examScore === null ? "Not taken" : `${Math.round(r.examScore * 100)}%`} />
        </dl>
      </Card>

      <Checklist {...p} active={active} />

      <section aria-label="Product coverage">
        <h2 className="mb-2 text-sm font-semibold">Coverage</h2>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {[null, ...active.map((x) => x.id)].filter((id) => p.scope === "all" || (p.scope === "business" ? id === null : id === p.scope)).map((scope) => {
            const cov = scopeCoverage(p.docs, scope)
            const mine = p.docs.filter((d) => !d.parent_id && d.product_id === scope)
            const failed = mine.some((d) => d.status === "failed")
            return (
              <button
                key={scope ?? "business"}
                type="button"
                onClick={() => p.onScope(scope ?? "business")}
                className="flex min-w-[200px] items-center gap-3 rounded-xl border bg-panel p-3 text-left transition-colors duration-150 hover:bg-surface"
              >
                <Ring value={cov.total ? cov.done / cov.total : 0} size={44} stroke={5}>
                  <span className="text-[10px] tabular-nums">{Math.round(cov.done)}/{cov.total}</span>
                </Ring>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 truncate font-medium">
                    {scopeName(scope, p.products)}
                    {failed && <span aria-label="A source needs attention" className="size-2 rounded-full bg-warning" />}
                  </span>
                  <span className="text-xs text-muted tabular-nums">{Math.round(cov.done)} of {cov.total} topics · {mine.length} source{mine.length === 1 ? "" : "s"}</span>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <Card>
        <CardHeader title="Recent activity" />
        <QueryView
          query={p.activity}
          isEmpty={(d) => d.length === 0}
          rows={3}
          skeleton={<div className="space-y-2 p-4"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-4 w-2/5" /></div>}
          empty={<EmptyState title="Nothing yet" hint="What your agent learns will show up here." />}
        >
          {(items) => (
            <ul className="divide-y">
              {items.map((a) => (
                <li key={a.id} className="flex items-baseline gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 break-words">{a.message}</span>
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

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function Checklist({ docs, active, onAdd, onPreview, scope: filter }: Props & { active: Product[] }) {
  const biz = scopeCoverage(docs, null)
  const groups = [{ scope: null as string | null, name: "Your business", topics: BUSINESS_TOPICS }, ...active.map((x) => ({ scope: x.id, name: x.name, topics: PRODUCT_TOPICS }))].filter((g) => filter === "all" || (filter === "business" ? g.scope === null : g.scope === filter))
  const done = groups.reduce((n, g) => n + g.topics.filter((t) => topicState(docs, g.scope, t.key) === "done").length, 0)
  const total = groups.reduce((n, g) => n + g.topics.length, 0)
  const complete = total > 0 && done === total
  const [open, setOpen] = useState<boolean | null>(null)
  const expanded = open ?? !complete
  // Product groups start collapsed, except the first one that still has work to do.
  const firstIncomplete = groups.find((g) => g.scope && g.topics.some((t) => topicState(docs, g.scope, t.key) !== "done"))?.scope
  void biz

  return (
    <Card>
      <button type="button" aria-expanded={expanded} onClick={() => setOpen(!expanded)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Teach your agent</h2>
            {complete && <span className="inline-flex items-center gap-1 rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-emerald-400 duration-300 animate-in zoom-in-90 motion-reduce:animate-none"><Check className="size-3" /> Fully trained</span>}
          </div>
          <p className="text-[13px] text-muted tabular-nums">{done} of {total} done</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div className="h-full bg-accent transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
        </div>
        <ChevronDown className={cn("size-4 text-muted transition-transform duration-200", expanded && "rotate-180")} aria-hidden />
      </button>
      {expanded && (
        <div className="divide-y border-t">
          {groups.map((g) => (
            <Group key={g.scope ?? "business"} name={g.name} scope={g.scope} topics={g.topics} docs={docs} defaultOpen={g.scope === null || g.scope === firstIncomplete} onAdd={onAdd} onPreview={onPreview} />
          ))}
        </div>
      )}
    </Card>
  )
}

function Group({ name, scope, topics, docs, defaultOpen, onAdd, onPreview }: { name: string; scope: string | null; topics: Topic[]; docs: Doc[]; defaultOpen: boolean; onAdd: Props["onAdd"]; onPreview: Props["onPreview"] }) {
  const [open, setOpen] = useState(defaultOpen)
  const cov = scopeCoverage(docs, scope)
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-surface">
        <span className="font-medium">{name}</span>
        <span className="flex items-center gap-2 text-xs tabular-nums text-muted">{Math.round(cov.done)} of {cov.total}<ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden /></span>
      </button>
      {open && (
        <ul className="pb-2">
          {topics.map((t) => {
            const state = topicState(docs, scope, t.key)
            const covering = coveringDocs(docs, scope, t.key)
            const Icon = state === "done" ? Check : state === "partial" ? CircleDot : Circle
            return (
              <li key={t.key} className="flex items-start gap-3 px-4 py-2">
                <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", state === "done" ? "text-emerald-400" : state === "partial" ? "text-warning" : "text-muted")} />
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
                          <button type="button" onClick={() => onPreview(d)} className="max-w-[12rem] truncate rounded-md bg-surface px-1.5 py-0.5 text-xs text-muted hover:text-ink">{d.title}</button>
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
