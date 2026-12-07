import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Field, FormError } from "@/components/FormBits"
import { TagInput } from "@/components/TagInput"
import { EmptyState, QueryView } from "@/components/states"
import { useToast } from "@/components/Toast"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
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

  // Keep a valid item selected, so the editor is never empty while there is work.
  useEffect(() => {
    if (filter === "open" && list.length && !list.some((g) => g.id === selectedId)) setSelectedId(list[0].id)
  }, [list, selectedId, filter])
  const selected = list.find((g) => g.id === selectedId) ?? null

  return (
    <QueryView
      query={query}
      isEmpty={(d) => d.length === 0}
      empty={
        <Card>
          <EmptyState
            title="Nothing to review"
            hint="Questions your agent couldn't answer, and places where your sources disagree, show up here."
            action={<Button asChild size="sm" variant="outline"><Link to="/agent/test">Test your agent</Link></Button>}
          />
        </Card>
      }
    >
      {() => (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card className="flex max-h-[70vh] flex-col overflow-hidden">
            <div className="flex gap-2 border-b p-3">
              <div className="flex-1"><Select value={filter} onValueChange={setFilter} options={FILTERS} /></div>
              <div className="flex-1"><Select value={sort} onValueChange={setSort} options={SORTS} /></div>
            </div>
            {list.length === 0 ? (
              <EmptyState title={filter === "open" ? "All caught up" : "Nothing here"} hint={filter === "open" ? "Your agent has answers for everything visitors asked." : "Items you move here will be listed."} />
            ) : (
              <ul className="divide-y overflow-y-auto">
                {list.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      aria-current={g.id === selectedId}
                      onClick={() => setSelectedId(g.id)}
                      className={cn("block w-full px-4 py-3 text-left transition-colors duration-150 hover:bg-surface", g.id === selectedId && "bg-surface")}
                    >
                      <p className="line-clamp-2 break-words font-medium">{g.question}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        {g.source === "conflict" ? (
                          <Badge variant="outline">Sources disagree</Badge>
                        ) : (
                          <span className="tabular-nums">Asked {g.times_asked} time{g.times_asked === 1 ? "" : "s"}</span>
                        )}
                        <span>· {timeAgo(g.last_asked_at)}</span>
                        {g.source === "team_reply" && <Badge>From your team</Badge>}
                        {g.product_id && <Badge variant="outline">{scopeName(g.product_id, products)}</Badge>}
                        {g.page_url && <span className="max-w-[10rem] truncate">· {g.page_url}</span>}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4">
            {selected ? (
              <Editor key={selected.id} gap={selected} products={products} next={() => {
                const i = list.findIndex((g) => g.id === selected.id)
                setSelectedId((list[i + 1] ?? list[i - 1])?.id ?? null)
              }} />
            ) : (
              <EmptyState title="Pick a question" hint="Choose one on the left to teach your agent the answer." />
            )}
          </Card>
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
  const options = [{ value: "none", label: "Whole business" }, ...products.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))]

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!question.trim() || !answer.trim()) return
        teach.mutate({ gap, question: question.trim(), phrasings, answer: answer.trim(), productId }, { onSuccess: () => { toast("Your agent now knows this", "success"); next() } })
      }}
    >
      {conflict && <ConflictPanel conflict={conflict} disabled={closed} onUse={setAnswer} />}
      {gap.source === "team_reply" && <p className="text-[13px] text-muted">Your team already answered this in the inbox. Check the answer, then teach it.</p>}
      <Field label="Question">{(id) => <Input id={id} disabled={closed} value={question} onChange={(e) => setQuestion(e.target.value)} />}</Field>
      <Field label="Other ways people ask this">
        {(id) => <TagInput id={id} value={phrasings} onChange={setPhrasings} placeholder="Add another phrasing" normalize={(r) => r} invalidMessage="Enter a question" />}
      </Field>
      <Field label="Answer">{(id) => <Textarea id={id} rows={7} disabled={closed} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
      <Field label="Applies to">{(id) => <Select id={id} value={productId ?? "none"} onValueChange={(v) => setProductId(v === "none" ? null : v)} options={options} />}</Field>
      {gap.thread_id && (
        <p className="text-[13px] text-muted">
          Asked in a conversation. <Link className="underline hover:text-ink" to={`/inbox/${gap.thread_id}`}>Open the chat</Link>
        </p>
      )}
      <FormError error={teach.error ?? dismiss.error} />
      {!closed &&
        (dismissing ? (
          <div className="space-y-2 rounded-xl border p-3">
            <Field label="Why dismiss? (optional)">{(id) => <Input id={id} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={conflict ? "Both are right, they mean different things" : "Not relevant, spam, test…"} />}</Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setDismissing(false)}>Back</Button>
              <Button type="button" variant="outline" disabled={dismiss.isPending} onClick={() => dismiss.mutate({ id: gap.id, reason: reason.trim() || null }, { onSuccess: next })}>Dismiss</Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-between gap-2">
            <Button type="button" variant="ghost" onClick={() => setDismissing(true)}>Dismiss</Button>
            <Button type="submit" disabled={teach.isPending || !answer.trim() || !question.trim()}>{teach.isPending ? "Teaching" : "Teach the agent"}</Button>
          </div>
        ))}
    </form>
  )
}

function ConflictPanel({ conflict, disabled, onUse }: { conflict: Conflict; disabled: boolean; onUse: (text: string) => void }) {
  const side = (title: string, says: string, website: boolean, url: string | null) => (
    <div className="space-y-1.5 rounded-lg border p-3">
      <p className="text-xs text-muted">
        {website ? "Website page" : "Your knowledge"}: {url ? <a className="underline hover:text-ink" href={url} target="_blank" rel="noreferrer">{title}</a> : title}
      </p>
      <p className="break-words">{says}</p>
      {!disabled && (
        <Button type="button" size="sm" variant="outline" onClick={() => onUse(says)}>
          Use this
        </Button>
      )}
    </div>
  )
  const website = conflict.this_website || conflict.other_website
  return (
    <div className="space-y-2 text-[13px]">
      <p>Two of your sources give different answers. Until you fix this, your agent goes with your own written answer over a website page.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {side(conflict.this_title, conflict.this_says, conflict.this_website, conflict.this_url)}
        {side(conflict.other_title, conflict.other_says, conflict.other_website, conflict.other_url)}
      </div>
      <p className="text-muted">
        Write the correct answer below and teach it. {website && "If the website page is the one that is wrong, also fix the page and click Relearn on it in Sources."}
      </p>
    </div>
  )
}
