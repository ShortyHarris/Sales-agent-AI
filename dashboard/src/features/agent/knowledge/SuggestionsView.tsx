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
    return rows.sort((a, b) => (sort === "asked" ? b.times_asked - a.times_asked || b.last_asked_at.localeCompare(a.last_asked_at) : b.last_asked_at.localeCompare(a.last_asked_at)))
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
            title="No unanswered questions"
            hint="When visitors ask something your agent can't answer, it shows up here."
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
                        <span className="tabular-nums">Asked {g.times_asked} time{g.times_asked === 1 ? "" : "s"}</span>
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
            <Field label="Why dismiss? (optional)">{(id) => <Input id={id} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Not relevant, spam, test…" />}</Field>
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
