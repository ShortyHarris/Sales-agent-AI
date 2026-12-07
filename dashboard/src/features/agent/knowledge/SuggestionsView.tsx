import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Field, FormError } from "@/components/FormBits"
import { Check, ChevronRight, Lightbulb } from "@/components/icons"
import { TagInput } from "@/components/TagInput"
import { EmptyState, QueryView } from "@/components/states"
import { useToast } from "@/components/Toast"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, dialogFooter } from "@/components/ui/dialog"
import { Input, Textarea } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { timeAgo } from "./bits"
import { useDismissGap, useTeachGap } from "./hooks"
import { scopeName } from "./bits"
import type { Gap, Product } from "./model"

type Props = {
  query: { data: Gap[] | undefined; error: unknown; refetch: () => unknown }
  products: Product[]
  scope: string
}

const FILTERS = [
  { value: "open", label: "Open" },
  { value: "answered", label: "Answered" },
  { value: "dismissed", label: "Dismissed" },
]
type Conflict = { this_says: string; other_says: string; this_title: string; other_title: string; this_website: boolean; other_website: boolean; this_url: string | null; other_url: string | null }

/** Two learned sources that give different answers. Filed by the KB Conflict Check workflow. */
function readConflict(g: Gap): Conflict | null {
  if (g.source !== "conflict" || !g.conflict_detail || typeof g.conflict_detail !== "object") return null
  const d = g.conflict_detail as Record<string, unknown>
  const text = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "")
  return {
    this_says: text("this_says"),
    other_says: text("other_says"),
    this_title: text("this_title"),
    other_title: text("other_title"),
    this_website: d.this_website === true,
    other_website: d.other_website === true,
    this_url: text("this_url") || null,
    other_url: text("other_url") || null,
  }
}

const SORTS = [
  { value: "asked", label: "Most asked" },
  { value: "new", label: "Newest" },
]

export function SuggestionsView({ query, products, scope }: Props) {
  const [filter, setFilter] = useState("open")
  const [sort, setSort] = useState("asked")
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const list = useMemo(() => {
    const all = query.data ?? []
    const rows = all.filter((g) => {
      if (g.status !== filter) return false
      if (scope === "business") return !g.product_id
      return scope === "all" || g.product_id === scope
    })
    // Disagreeing sources come first: the agent may be giving a wrong answer right now.
    const conflictFirst = (a: Gap, b: Gap) => Number(b.source === "conflict") - Number(a.source === "conflict")
    return rows.sort((a, b) => conflictFirst(a, b) || (sort === "asked" ? b.times_asked - a.times_asked || b.last_asked_at.localeCompare(a.last_asked_at) : b.last_asked_at.localeCompare(a.last_asked_at)))
  }, [query.data, filter, sort, scope])

  const selected = list.find((g) => g.id === selectedId) ?? null

  const [, setParams] = useSearchParams()
  const showAllProducts = () =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.delete("product")
      return n
    }, { replace: true })

  function emptyList() {
    const about = scope === "all" ? null : scope === "business" ? "your whole business" : scopeName(scope, products)
    const showAll = about && <Button size="sm" variant="outline" onClick={showAllProducts}>Show all products</Button>
    if (filter === "open")
      return <EmptyState icon={Check} tone="done" title={about ? `Nothing open for ${about}` : "All caught up"} hint="There are no questions waiting for an answer here." action={showAll} />
    return (
      <EmptyState
        icon={Lightbulb}
        title={filter === "answered" ? "No answered questions yet" : "Nothing dismissed"}
        hint={filter === "answered" ? "Questions you teach your agent are kept here." : "Questions you dismiss are kept here."}
        action={showAll}
      />
    )
  }

  return (
    <QueryView
      query={query}
      isEmpty={(d) => d.length === 0}
      empty={
        <Card>
          <EmptyState
            icon={Lightbulb}
            title="No questions to review yet"
            hint="Questions your agent couldn't answer, and places where your sources disagree, show up here."
            action={<Button asChild size="sm" variant="outline"><Link to="/agent/test">Test your agent</Link></Button>}
          />
        </Card>
      }
    >
      {() => (
        <div>
          <div className="flex gap-2 pb-3">
            <div className="w-36"><Select value={filter} onValueChange={setFilter} options={FILTERS} /></div>
            <div className="w-40"><Select value={sort} onValueChange={setSort} options={SORTS} /></div>
          </div>
          {list.length === 0 ? (
            <Card>{emptyList()}</Card>
          ) : (
            <ul className="divide-y border-y">
              {list.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setSelectedId(g.id)}
                    className="flex w-full items-center gap-4 px-2 py-4 text-left transition-colors duration-150 -outline-offset-2 hover:bg-surface active:bg-surface"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words font-medium">{g.question}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted">
                        {g.source === "conflict" ? (
                          <Badge variant="warning">Sources disagree</Badge>
                        ) : (
                          <span className="tabular-nums">Asked {g.times_asked} time{g.times_asked === 1 ? "" : "s"}</span>
                        )}
                        {g.source === "team_reply" && <Badge variant="info">From your team</Badge>}
                        {g.product_id && <span>· {scopeName(g.product_id, products)}</span>}
                        <span>· {timeAgo(g.last_asked_at)}</span>
                        {g.page_url && <span className="max-w-[16rem] truncate">· {g.page_url}</span>}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Dialog title={selected?.source === "conflict" ? "Sources disagree" : "Teach this answer"} open={Boolean(selected)} onOpenChange={(o) => !o && setSelectedId(null)} keepOpen>
            {selected && (
              <Editor key={selected.id} gap={selected} products={products} next={() => {
                const i = list.findIndex((g) => g.id === selected.id)
                setSelectedId((list[i + 1] ?? list[i - 1])?.id ?? null)
              }} />
            )}
          </Dialog>
        </div>
      )}
    </QueryView>
  )
}

function Editor({ gap, products, next }: { gap: Gap; products: Product[]; next: () => void }) {
  const teach = useTeachGap()
  const dismiss = useDismissGap()
  const toast = useToast()
  const [question, setQuestion] = useState(gap.question)
  const [phrasings, setPhrasings] = useState<string[]>([])
  const [answer, setAnswer] = useState(gap.suggested_answer ?? "")
  const conflict = readConflict(gap)
  const [productId, setProductId] = useState<string | null>(gap.product_id)
  const [dismissing, setDismissing] = useState(false)
  const [reason, setReason] = useState("")
  const closed = gap.status !== "open"
  // Moving on to the next question starts at the top, not where the last one was scrolled to.
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    form.current?.parentElement?.scrollTo(0, 0)
  }, [])
  const options = [{ value: "none", label: "Whole business" }, ...products.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))]

  return (
    <form
      ref={form}
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!question.trim() || !answer.trim()) return
        teach.mutate({ gap, question: question.trim(), phrasings, answer: answer.trim(), productId }, { onSuccess: () => { toast("Your agent now knows this", "success"); next() } })
      }}
    >
      {conflict && <ConflictPanel conflict={conflict} disabled={closed} answer={answer} onUse={setAnswer} />}
      {gap.source === "team_reply" && <p className="text-[13px] text-muted">Your team already answered this in the inbox. Check the answer, then teach it.</p>}
      <Field label="Question">{(id) => <Input id={id} disabled={closed} value={question} onChange={(e) => setQuestion(e.target.value)} />}</Field>
      <Field label="Answer">{(id) => <Textarea id={id} rows={5} disabled={closed} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
      <Field label="Other ways people ask this">
        {(id) => <TagInput id={id} value={phrasings} onChange={setPhrasings} placeholder="Add another phrasing" normalize={(r) => r} invalidMessage="Enter a question" />}
      </Field>
      <Field label="Applies to">{(id) => <Select id={id} value={productId ?? "none"} onValueChange={(v) => setProductId(v === "none" ? null : v)} options={options} />}</Field>
      {gap.thread_id && (
        <p className="text-[13px] text-muted">
          Asked in a conversation. <Link className="underline hover:text-ink" to={`/inbox/${gap.thread_id}`}>Open the chat</Link>
        </p>
      )}
      <FormError error={teach.error ?? dismiss.error} />
      {!closed &&
        (dismissing ? (
          <div className={cn(dialogFooter, "flex-col")}>
            <Field label="Why dismiss? (optional)">{(id) => <Input id={id} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={conflict ? "Both are right, they mean different things" : "Not relevant, spam, test…"} />}</Field>
            <div className="flex justify-between gap-2">
              <Button type="button" variant="ghost" onClick={() => setDismissing(false)}>Back</Button>
              <Button type="button" variant="outline" disabled={dismiss.isPending} onClick={() => dismiss.mutate({ id: gap.id, reason: reason.trim() || null }, { onSuccess: next })}>Dismiss</Button>
            </div>
          </div>
        ) : (
          <div className={cn(dialogFooter, "justify-between")}>
            <Button type="button" variant="ghost" onClick={() => setDismissing(true)}>Dismiss</Button>
            <Button type="submit" disabled={teach.isPending || !answer.trim() || !question.trim()}>{teach.isPending ? "Teaching" : "Teach the agent"}</Button>
          </div>
        ))}
    </form>
  )
}

function ConflictPanel({ conflict, disabled, answer, onUse }: { conflict: Conflict; disabled: boolean; answer: string; onUse: (text: string) => void }) {
  const side = (title: string, says: string, website: boolean, url: string | null) => {
    const picked = answer === says
    return (
      <li className={cn("space-y-1 py-3 pl-3", picked ? "border-l-2 border-accent" : "border-l-2 border-line")}>
        <p className="break-words font-medium">{says}</p>
        <p className="text-[13px] text-muted">
          {website ? "Website page" : "Your knowledge"}: {url ? <a className="underline hover:text-ink" href={url} target="_blank" rel="noreferrer">{title}</a> : title}
        </p>
        {!disabled && (
          <button type="button" aria-pressed={picked} onClick={() => onUse(says)} className="text-[13px] font-medium text-brand hover:underline">
            {picked ? "Used as the answer" : "Use this answer"}
          </button>
        )}
      </li>
    )
  }
  const website = conflict.this_website || conflict.other_website
  return (
    <div className="space-y-3 border-b pb-4">
      <p className="text-muted">Pick the right one, or write your own below. Until then, your agent goes with your own written answer over a website page.</p>
      <ul className="space-y-2">
        {side(conflict.this_title, conflict.this_says, conflict.this_website, conflict.this_url)}
        {side(conflict.other_title, conflict.other_says, conflict.other_website, conflict.other_url)}
      </ul>
      {website && <p className="text-[13px] text-muted">If the website page is wrong, fix the page too, then choose Learn again for it in Sources.</p>}
    </div>
  )
}
