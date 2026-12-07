import { AlertTriangle, BookOpen, Check, ChevronRight, MoreHorizontal, Search } from "@/components/icons"
import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Field, FormError } from "@/components/FormBits"
import { EmptyState, QueryView } from "@/components/states"
import { useToast } from "@/components/Toast"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, dialogFooter } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input, Textarea } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { StatusBadge, TYPE_ICON, scopeName, timeAgo } from "./bits"
import { useChangeProduct, useDeleteDocuments, useRelearn, useUpdateDocument } from "./hooks"
import { useFlashing } from "./flash"
import { TYPE_LABEL, isWebsite, needsAttention, type Doc, type Product } from "./model"
import { TagInput } from "@/components/TagInput"

type Props = {
  query: { data: Doc[] | undefined; error: unknown; refetch: () => unknown }
  products: Product[]
  /** "all", "business", or a product id. */
  scope: string
  onPreview: (d: Doc) => void
  onReview: (d: Doc) => void
  onAdd: (tab?: "upload" | "website" | "text") => void
}

type NoRowsProps = {
  status: string
  filtered: boolean
  /** The product being looked at, if the list is narrowed to one. */
  about: string | null
  onClear: () => void
  onAdd: () => void
}

/** The list has sources, but none are showing: say why, and offer the way back. */
function NoRows({ status, filtered, about, onClear, onAdd }: NoRowsProps) {
  const showAll = <Button size="sm" variant="outline" onClick={onClear}>Show all sources</Button>
  if (status === "attention") return <EmptyState icon={Check} tone="done" title="Nothing needs attention" hint="No problems with the sources in this view." action={showAll} />
  if (about && !filtered)
    return (
      <EmptyState
        icon={BookOpen}
        title={`Nothing about ${about} yet`}
        hint="Add pricing, details or common questions so your agent can answer for it."
        action={<><Button size="sm" onClick={onAdd}>Add knowledge</Button>{showAll}</>}
      />
    )
  return <EmptyState icon={Search} title="Nothing matches" hint="No source fits this search and these filters." action={<Button size="sm" variant="outline" onClick={onClear}>Clear filters</Button>} />
}

const STATUS_OPTIONS = [
  { value: "all", label: "Any status" },
  { value: "attention", label: "Needs attention" },
  { value: "busy", label: "Learning now" },
  { value: "ready", label: "Ready" },
]
const SORTS = [
  { value: "new", label: "Newest" },
  { value: "name", label: "Name" },
  { value: "facts", label: "Facts learned" },
]

export function SourcesView({ query, products, scope, onPreview, onReview, onAdd }: Props) {
  const [params, setParams] = useSearchParams()
  const status = params.get("status") ?? "all"
  const setStatus = (v: string) =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      if (v === "all") n.delete("status")
      else n.set("status", v)
      return n
    }, { replace: true })
  const [search, setSearch] = useState("")
  const [type, setType] = useState("all")
  const [sort, setSort] = useState("new")
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const flashing = useFlashing()
  // One update for both address filters: two in a row would overwrite each other.
  const clearFilters = () => {
    setSearch("")
    setType("all")
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.delete("status")
      n.delete("product")
      return n
    }, { replace: true })
  }

  const [moving, setMoving] = useState<Doc[] | null>(null)
  const [editing, setEditing] = useState<Doc | null>(null)
  const [deleting, setDeleting] = useState<Doc[] | null>(null)
  const remove = useDeleteDocuments()
  const relearn = useRelearn()
  const toast = useToast()

  const typeOptions = [{ value: "all", label: "Any type" }, ...Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))]

  const view = (all: Doc[]) => {
    const roots = all.filter((d) => !d.parent_id)
    const q = search.trim().toLowerCase()
    const rows = roots.filter((d) => {
      if (scope === "business" && d.product_id) return false
      if (scope !== "all" && scope !== "business" && d.product_id !== scope) return false
      if (type !== "all" && d.source_type !== type) return false
      if (status === "attention" && !needsAttention(d)) return false
      if (status === "busy" && !["pending", "reading", "learning"].includes(d.status)) return false
      if (status === "ready" && d.status !== "indexed") return false
      return !q || d.title.toLowerCase().includes(q)
    })
    return rows.sort((a, b) =>
      sort === "name" ? a.title.localeCompare(b.title) : sort === "facts" ? b.chunk_count - a.chunk_count : b.created_at.localeCompare(a.created_at),
    )
  }

  // Rows hidden by a filter must not stay ticked, or a bulk delete would take them too.
  useEffect(() => setSelected(new Set()), [search, type, status, scope])

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <div className="space-y-3">
      <QueryView
        query={query}
        isEmpty={(d) => d.length === 0}
        empty={
          <Card>
            <EmptyState
              icon={BookOpen}
              title="Teach your agent about your business"
              hint="It answers from your website, files and notes. Start with any one."
              action={
                <>
                  <Button size="sm" onClick={() => onAdd("website")}>Import website</Button>
                  <Button size="sm" variant="outline" onClick={() => onAdd("upload")}>Upload files</Button>
                  <Button size="sm" variant="outline" onClick={() => onAdd("text")}>Write pricing</Button>
                </>
              }
            />
          </Card>
        }
      >
        {(all) => {
          const rows = view(all)
          const attention = all.filter((d) => !d.parent_id && needsAttention(d)).length
          const kidsOf = (id: string) => all.filter((d) => d.parent_id === id)
          return (
            <>
              {attention > 0 && status !== "attention" && (
                <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/40 bg-panel px-4 py-3">
                  <AlertTriangle className="size-4 text-warning" aria-hidden />
                  <p className="flex-1 font-medium">{attention} source{attention > 1 ? "s" : ""} need{attention > 1 ? "" : "s"} attention</p>
                  <Button size="sm" variant="outline" onClick={() => setStatus("attention")}>Review</Button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Input aria-label="Search sources" placeholder="Search by title" className="w-full sm:w-56" value={search} onChange={(e) => setSearch(e.target.value)} />
                <div className="w-36"><Select value={type} onValueChange={setType} options={typeOptions} /></div>
                <div className="w-40"><Select value={status} onValueChange={setStatus} options={STATUS_OPTIONS} /></div>
                <div className="w-36"><Select value={sort} onValueChange={setSort} options={SORTS} /></div>
              </div>

              {selected.size > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface px-3 py-2" role="status">
                  <span className="flex-1 text-[13px] tabular-nums">{selected.size} selected</span>
                  <Button size="sm" variant="outline" onClick={() => setMoving(all.filter((d) => selected.has(d.id)))}>Change product</Button>
                  <Button size="sm" variant="destructive" onClick={() => setDeleting(all.filter((d) => selected.has(d.id)))}>Delete</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
                </div>
              )}

              <Card className="overflow-x-auto">
                {rows.length === 0 ? (
                  <NoRows
                    status={status}
                    filtered={Boolean(search.trim()) || type !== "all" || status !== "all"}
                    about={scope === "all" ? null : scope === "business" ? "your whole business" : scopeName(scope, products)}
                    onClear={clearFilters}
                    onAdd={() => onAdd()}
                  />
                ) : (
                  <table className="w-full min-w-[720px] text-left">
                    <thead className="border-b text-xs text-muted">
                      <tr>
                        <th className="w-10 px-3 py-2"><span className="sr-only">Select</span></th>
                        <th className="px-2 py-2 font-medium">Source</th>
                        <th className="px-2 py-2 font-medium">Applies to</th>
                        <th className="px-2 py-2 font-medium">Status</th>
                        <th className="px-2 py-2 text-right font-medium">Facts learned</th>
                        <th className="px-2 py-2 font-medium">Updated</th>
                        <th className="w-10 px-2 py-2"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.flatMap((d) => {
                        const kids = kidsOf(d.id)
                        const expanded = open.has(d.id)
                        const list = [{ doc: d, child: false }, ...(expanded ? kids.map((k) => ({ doc: k, child: true })) : [])]
                        return list.map(({ doc, child }) => {
                          const Icon = TYPE_ICON[doc.source_type] ?? TYPE_ICON.text
                          return (
                            <tr key={doc.id} className={cn("border-b last:border-0 transition-colors duration-700", flashing.has(doc.id) && "bg-surface")}>
                              <td className="px-3 py-2">
                                {!child && <input type="checkbox" aria-label={`Select ${doc.title}`} className="size-4 accent-[var(--accent)]" checked={selected.has(doc.id)} onChange={() => toggle(doc.id)} />}
                              </td>
                              <td className={cn("px-2 py-2", child && "pl-8")}>
                                <div className="flex items-center gap-2">
                                  {!child && kids.length > 0 ? (
                                    <button type="button" aria-expanded={expanded} aria-label={`${expanded ? "Hide" : "Show"} ${kids.length} pages`} className="relative rounded p-1 text-muted after:absolute after:-inset-1.5 transition-[transform,background-color,color,border-color] duration-150 ease-out motion-safe:active:scale-[0.97] hover:text-ink" onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(d.id)) n.delete(d.id); else n.add(d.id); return n })}>
                                      <ChevronRight className={cn("size-4 transition-transform duration-150", expanded && "rotate-90")} />
                                    </button>
                                  ) : null}
                                  <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-muted"><Icon className="size-4" /></span>
                                  <div className="min-w-0">
                                    <button type="button" className="block max-w-[22rem] truncate text-left font-medium hover:underline" onClick={() => onPreview(doc)}>{doc.title}</button>
                                    <p className="text-xs text-muted">
                                      {TYPE_LABEL[doc.source_type]}{!child && kids.length > 0 ? ` · ${kids.length} page${kids.length > 1 ? "s" : ""}` : ""}
                                      {!child && kids.some((k) => k.status === "failed") && <span className="font-medium text-warning"> · {kids.filter((k) => k.status === "failed").length} failed</span>}
                                    </p>
                                    {doc.status === "failed" && doc.error && <p className="max-w-[22rem] text-xs text-danger">{doc.error}</p>}
                                  </div>
                                </div>
                              </td>
                              <td className="px-2 py-2 text-muted">{scopeName(doc.product_id, products)}</td>
                              <td className="px-2 py-2"><StatusBadge doc={doc} /></td>
                              <td className="px-2 py-2 text-right tabular-nums">{doc.chunk_count}</td>
                              <td className="px-2 py-2 text-muted tabular-nums">{isWebsite(doc) && doc.last_synced_at ? `Synced ${timeAgo(doc.last_synced_at)}` : timeAgo(doc.updated_at)}</td>
                              <td className="px-2 py-2">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" aria-label={`Actions for ${doc.title}`}><MoreHorizontal /></Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="min-w-48">
                                    {doc.status === "awaiting_review" && <DropdownMenuItem onSelect={() => onReview(doc)}>Review pages</DropdownMenuItem>}
                                    <DropdownMenuItem onSelect={() => onPreview(doc)}>Preview what it learned</DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setEditing(doc)}>Edit</DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setMoving([doc])}>Change product</DropdownMenuItem>
                                    {isWebsite(doc) && <DropdownMenuItem onSelect={() => { relearn.mutate([doc]); toast("Checking for changes…") }}>Sync now</DropdownMenuItem>}
                                    <DropdownMenuItem onSelect={() => { relearn.mutate([doc]); toast("Learning again…") }}>Learn again</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-danger" onSelect={() => setDeleting([doc])}>Delete</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </td>
                            </tr>
                          )
                        })
                      })}
                    </tbody>
                  </table>
                )}
              </Card>
            </>
          )
        }}
      </QueryView>

      <MoveDialog docs={moving} products={products} onClose={() => setMoving(null)} onSaved={() => { setMoving(null); setSelected(new Set()) }} />
      <EditDialog doc={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting && deleting.length > 1 ? `Delete ${deleting.length} sources?` : "Delete this source?"}
        description="Your agent will forget what it learned from it. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => deleting && remove.mutate(deleting, { onSuccess: () => { setSelected(new Set()); toast("Deleted") } })}
      />
      <FormError error={remove.error ?? relearn.error} />
    </div>
  )
}

function MoveDialog({ docs, products, onClose, onSaved }: { docs: Doc[] | null; products: Product[]; onClose: () => void; onSaved: () => void }) {
  const move = useChangeProduct()
  const [value, setValue] = useState("none")
  // Start from where the sources are now, so pressing Save cannot move them by surprise.
  useEffect(() => {
    if (docs) setValue(docs.every((d) => d.product_id === docs[0]?.product_id) ? (docs[0]?.product_id ?? "none") : "none")
  }, [docs])
  const options = useMemo(() => [{ value: "none", label: "Whole business" }, ...products.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))], [products])
  return (
    <Dialog title="Change product" description="Choose what these sources apply to." open={Boolean(docs)} onOpenChange={(o) => !o && onClose()}>
      <div className="space-y-4">
        <Select value={value} onValueChange={setValue} options={options} />
        <FormError error={move.error} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={move.isPending} onClick={() => docs && move.mutate({ ids: docs.map((d) => d.id), productId: value === "none" ? null : value }, { onSuccess: onSaved })}>
            {move.isPending ? "Saving" : "Save"}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

const TEXT_TYPES = ["text", "qa", "template", "csv", "inbox_reply", "gap"]

function EditDialog({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
  return (
    <Dialog title="Edit source" open={Boolean(doc)} onOpenChange={(o) => !o && onClose()}>
      {doc && <EditForm key={doc.id} doc={doc} onClose={onClose} />}
    </Dialog>
  )
}

function EditForm({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const update = useUpdateDocument()
  const textual = TEXT_TYPES.includes(doc.source_type)
  const isQa = ["qa", "csv", "gap", "inbox_reply"].includes(doc.source_type)
  const [title, setTitle] = useState(doc.title)
  const [content, setContent] = useState(doc.content ?? "")
  const [questions, setQuestions] = useState(doc.questions)
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        // Changing the words means learning them again.
        const changes = textual ? { title: title.trim(), content, questions, status: "pending", error: null } : { title: title.trim() }
        update.mutate({ id: doc.id, changes }, { onSuccess: onClose })
      }}
    >
      <Field label={isQa ? "Question" : "Title"}>{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
      {isQa && <Field label="Other ways people ask this">{(id) => <TagInput id={id} value={questions} onChange={setQuestions} placeholder="Add another phrasing" normalize={(r) => r} invalidMessage="Enter a question" />}</Field>}
      {textual && <Field label={isQa ? "Answer" : "Text"}>{(id) => <Textarea id={id} rows={10} value={content} onChange={(e) => setContent(e.target.value)} />}</Field>}
      <FormError error={update.error} />
      <div className={dialogFooter}>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={update.isPending || !title.trim()}>{update.isPending ? "Saving" : "Save"}</Button>
      </div>
    </form>
  )
}
