import { DEFAULT_EXCLUDES } from "./crawl"
import { ArrowLeft, ChevronRight, FileUp, Globe, ListChecks, MessageSquareQuote, Table2, Type, X, type LucideIcon } from "@/components/icons"
import Papa from "papaparse"
import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react"
import { Disclosure } from "@/components/Disclosure"
import { Field, FormError } from "@/components/FormBits"
import { TagInput } from "@/components/TagInput"
import { useToast } from "@/components/Toast"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input, Textarea } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useAccount } from "@/features/auth/AccountProvider"
import { isHttpUrl } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useCreateDocuments } from "./hooks"
import { BUSINESS_TOPICS, PRODUCT_TOPICS, TEMPLATES, composeTemplate, type Product } from "./model"
import { ACCEPT, MAX_FILES, formatBytes, uploadKnowledgeFile, validateFile } from "./upload"

export type AddTab = "upload" | "website" | "text" | "qa" | "template" | "csv"

export type AddRequest = {
  nonce: number
  tab?: AddTab
  productId?: string | null
  topic?: string
  question?: string
  phrasings?: string[]
  answer?: string
  files?: File[]
}

type Method = { id: AddTab; label: string; hint: string; intro: string; Icon: LucideIcon }

const GROUPS: { title: string; methods: Method[] }[] = [
  {
    title: "Bring what you have",
    methods: [
      { id: "upload", label: "Upload files", hint: "PDF, Word, text or CSV", intro: "Brochures, price lists, handbooks. Anything with real text in it.", Icon: FileUp },
      { id: "website", label: "Website", hint: "One page or your whole site", intro: "Your agent reads your pages and learns what is on them.", Icon: Globe },
      { id: "text", label: "Write or paste", hint: "Notes, policies, sales scripts", intro: "Type it, or paste it from anywhere.", Icon: Type },
    ],
  },
  {
    title: "Write the answers",
    methods: [
      { id: "qa", label: "Q&A", hint: "An exact answer to a common question", intro: "Use this for answers that must never vary, like prices or guarantees.", Icon: MessageSquareQuote },
      { id: "template", label: "Guided template", hint: "We ask, you fill in", intro: "Fill in what applies. Empty fields are not saved.", Icon: ListChecks },
      { id: "csv", label: "Import Q&As", hint: "Many answers at once, from a CSV", intro: "One row for each question and its answer.", Icon: Table2 },
    ],
  },
]

const METHODS = GROUPS.flatMap((g) => g.methods)

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: AddRequest
  products: Product[]
  onCrawlStarted: (documentId: string) => void
}

/** Two steps: choose a way to teach, then see only that form. */
export function AddSheet({ open, onOpenChange, request, products, onCrawlStarted }: Props) {
  const [tab, setTab] = useState<AddTab | null>(request.tab ?? null)
  // A form stays mounted once opened, so going back never throws away what was typed.
  const [visited, setVisited] = useState<AddTab[]>(request.tab ? [request.tab] : [])
  const [direction, setDirection] = useState<"forward" | "back" | null>(null)
  const [productId, setProductId] = useState<string | null>(request.productId ?? null)
  const root = useRef<HTMLDivElement>(null)
  const last = useRef<AddTab | null>(tab)
  const active = products.filter((p) => p.active)
  const done = () => onOpenChange(false)
  const shared = { productId, products: active, onDone: done, request }

  function go(next: AddTab | null) {
    setDirection(next ? "forward" : "back")
    if (next) {
      last.current = next
      setVisited((v) => (v.includes(next) ? v : [...v, next]))
    }
    setTab(next)
  }

  // Moving between steps takes the focus along: to the new title, or back to the row that was chosen.
  useEffect(() => {
    if (!direction) return
    root.current?.querySelector<HTMLElement>(tab ? `[data-title="${tab}"]` : `[data-method="${last.current}"]`)?.focus()
  }, [tab, direction])

  // The sheet is portalled but its events still reach the page behind, which would reopen it on a drop.
  const keepDrop = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return
    e.preventDefault()
    e.stopPropagation()
  }

  const forms: Record<AddTab, ReactNode> = {
    upload: <UploadTab {...shared} />,
    website: <WebsiteTab {...shared} onCrawlStarted={(id) => { done(); onCrawlStarted(id) }} />,
    text: <TextTab {...shared} />,
    qa: <QaTab {...shared} goCsv={() => go("csv")} />,
    template: <TemplateTab {...shared} />,
    csv: <CsvTab {...shared} />,
  }
  const enter = direction === "forward" ? "duration-200 animate-in fade-in-0 slide-in-from-right-3" : direction === "back" ? "duration-200 animate-in fade-in-0 slide-in-from-left-3" : ""

  return (
    <Dialog title="Add knowledge" open={open} onOpenChange={onOpenChange} side="right" keepOpen={tab !== null} className="w-full overflow-hidden pt-0 sm:w-[520px]">
      <div ref={root} className="flex h-full flex-col" onDragOver={keepDrop} onDrop={keepDrop}>
        {/* The close button of the sheet sits at the right of this bar. */}
        <div className={cn("flex h-12 shrink-0 items-center border-b px-3", !tab && "border-transparent")}>
          {tab && (
            <button type="button" onClick={() => go(null)} className="flex h-8 items-center gap-1.5 rounded-full pl-2 pr-3 text-[13px] font-medium text-muted transition-[transform,background-color,color] duration-150 ease-out hover:bg-surface hover:text-ink motion-safe:active:scale-[0.97]">
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          {!tab && (
            <div className={cn("space-y-6 px-6 pb-8", enter)}>
              <header className="space-y-1">
                <h2 className="type-page">Add knowledge</h2>
                <p className="text-muted">Teach your agent something new. It learns within about a minute.</p>
              </header>
              {GROUPS.map((group) => (
                <section key={group.title} className="space-y-2">
                  <h3 className="type-subtitle">{group.title}</h3>
                  <ul className="divide-y overflow-hidden rounded-2xl border">
                    {group.methods.map(({ id, label, hint, Icon }) => (
                      <li key={id}>
                        <button type="button" data-method={id} onClick={() => go(id)} className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors duration-150 ease-out hover:bg-surface focus-visible:-outline-offset-2 active:bg-line/60 [li:first-child>&]:rounded-t-[15px] [li:last-child>&]:rounded-b-[15px]">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky text-brand">
                            <Icon className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">{label}</span>
                            <span className="block text-[13px] text-muted">{hint}</span>
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-muted transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-0.5" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {METHODS.filter((m) => visited.includes(m.id)).map((m) => (
            <div key={m.id} className={cn("min-h-full flex-col gap-5 px-6 pt-5", tab === m.id ? cn("flex", enter) : "hidden")}>
              <header className="space-y-1">
                <h2 data-title={m.id} tabIndex={-1} className="type-page outline-none">{m.label}</h2>
                <p className="text-muted">{m.intro}</p>
              </header>
              {/* A CSV names the product on each row. */}
              {m.id !== "csv" && active.length > 0 && (
                <Field label="Applies to">
                  {(id) => <Select id={id} value={productId ?? "none"} onValueChange={(v) => setProductId(v === "none" ? null : v)} options={scopeOptions(active)} />}
                </Field>
              )}
              {forms[m.id]}
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  )
}

const scopeOptions = (products: Product[]) => [{ value: "none", label: "Whole business" }, ...products.map((p) => ({ value: p.id, label: p.name }))]

type TabProps = { productId: string | null; products: Product[]; onDone: () => void; request: AddRequest }

const Tip = ({ children }: { children: ReactNode }) => <p className="text-[13px] text-muted">{children}</p>

const formClass = "flex flex-1 flex-col gap-4"

function useSubmit(onDone: () => void) {
  const toast = useToast()
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  async function run(fn: () => Promise<void>, message = "Learning… we'll let you know when it's ready") {
    setError(null)
    setBusy(true)
    try {
      await fn()
      toast(message)
      onDone()
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }
  return { error, setError, busy, run }
}

/** The main action, pinned to the bottom of the sheet with any error beside it. */
function Footer({ error, busy, label, disabled }: { error: unknown; busy: boolean; label: string; disabled?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-6 mt-auto space-y-2 whitespace-pre-line border-t bg-panel px-6 py-4">
      <FormError error={error} />
      <Button type="submit" disabled={busy || disabled} className="h-11 w-full text-[15px]">
        {busy ? "Adding…" : label}
      </Button>
    </div>
  )
}

/** One large target: tap anywhere to browse, or drop files on it. */
function DropZone({ title, hint, accept, multiple, onFiles }: { title: string; hint: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOver(false)
          if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files])
        }}
        className={cn(
          "flex w-full flex-col items-center gap-1 rounded-2xl border border-dashed border-ink/20 px-6 py-8 text-center transition-[transform,background-color,border-color] duration-150 ease-out hover:border-brand hover:bg-sky/40 motion-safe:active:scale-[0.99]",
          over && "border-brand bg-sky/60",
        )}
      >
        <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-sky text-brand">
          <FileUp className="size-6" aria-hidden />
        </span>
        <span className="font-medium">{over ? "Drop to add" : title}</span>
        <span className="text-[13px] text-muted">{hint}</span>
      </button>
      <input
        ref={input}
        type="file"
        multiple={multiple}
        accept={accept}
        className="sr-only"
        aria-label={title}
        tabIndex={-1}
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])])
          e.target.value = ""
        }}
      />
    </>
  )
}

/* ---------- upload ---------- */

// productId undefined means "follow Applies to"; a file only holds its own once it is changed.
type Queued = { key: string; file: File; productId?: string | null; error: string | null }

function UploadTab({ productId, products, onDone, request }: TabProps) {
  const { account } = useAccount()
  const { error, setError, busy, run } = useSubmit(onDone)
  const [queue, setQueue] = useState<Queued[]>(() => (request.files ?? []).map(toQueued))
  const scopeOf = (q: Queued) => (q.productId === undefined ? productId : q.productId)

  function add(files: File[]) {
    setError(queue.length + files.length > MAX_FILES ? `You can add up to ${MAX_FILES} files at once.` : null)
    setQueue((q) => [...q, ...files.slice(0, MAX_FILES - q.length).map(toQueued)])
  }
  const valid = queue.filter((q) => !q.error)

  return (
    <form
      className={formClass}
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid.length) return setError("Add at least one file.")
        void run(async () => {
          const failures: string[] = []
          for (const q of valid) {
            try {
              await uploadKnowledgeFile(account.id, { file: q.file, productId: queue.length > 1 ? scopeOf(q) : productId })
              // Drop it from the list, so trying again does not upload it twice.
              setQueue((list) => list.filter((x) => x !== q))
            } catch (err) {
              failures.push(`${q.file.name}: ${err instanceof Error ? err.message : "failed"}`)
            }
          }
          if (failures.length) throw new Error(failures.join("\n"))
        })
      }}
    >
      <DropZone title="Choose files or drop them here" hint={`Up to ${MAX_FILES} files, 20 MB each`} accept={ACCEPT} multiple onFiles={add} />

      {queue.length > 0 && (
        <ul className="divide-y rounded-2xl border">
          {queue.map((q) => (
            <li key={q.key} className="px-4 py-3 duration-200 animate-in fade-in-0">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate font-medium">{q.file.name}</span>
                <span className="text-xs tabular-nums text-muted">{formatBytes(q.file.size)}</span>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${q.file.name}`} onClick={() => setQueue((all) => all.filter((x) => x.key !== q.key))}>
                  <X />
                </Button>
              </div>
              {q.error ? (
                <p className="mt-1 text-[13px] text-danger">{q.error}</p>
              ) : (
                // With one file, "Applies to" above already says it.
                products.length > 0 && queue.length > 1 && (
                  <div className="mt-2 max-w-xs">
                    <Select
                      value={scopeOf(q) ?? "none"}
                      onValueChange={(v) => setQueue((all) => all.map((x) => (x.key === q.key ? { ...x, productId: v === "none" ? null : v } : x)))}
                      options={scopeOptions(products)}
                    />
                  </div>
                )
              )}
            </li>
          ))}
        </ul>
      )}
      <Tip>Text PDFs work best. Scanned PDFs (images of text) can't be read yet.</Tip>
      <Footer error={error} busy={busy} label={valid.length > 1 ? `Add ${valid.length} files` : "Add file"} disabled={!valid.length} />
    </form>
  )
}

const toQueued = (file: File): Queued => ({ key: `${file.name}-${file.size}-${Math.random()}`, file, error: validateFile(file) })

/* ---------- website ---------- */

const pathTag = (raw: string) => (raw.startsWith("/") ? raw : `/${raw}`)

function WebsiteTab({ productId, onDone, onCrawlStarted }: TabProps & { onCrawlStarted: (id: string) => void }) {
  const create = useCreateDocuments()
  const { error, setError, busy, run } = useSubmit(onDone)
  const [mode, setMode] = useState<"url" | "crawl" | "sitemap">("crawl")
  const [url, setUrl] = useState("")
  const [max, setMax] = useState(25)
  const [include, setInclude] = useState<string[]>([])
  const [exclude, setExclude] = useState<string[]>(DEFAULT_EXCLUDES)
  const [weekly, setWeekly] = useState(true)
  const [linkable, setLinkable] = useState(true)

  const modes: { id: typeof mode; label: string }[] = [
    { id: "url", label: "Single page" },
    { id: "crawl", label: "Crawl site" },
    { id: "sitemap", label: "Sitemap" },
  ]

  return (
    <form
      className={formClass}
      onSubmit={(e) => {
        e.preventDefault()
        const value = url.trim()
        if (!isHttpUrl(value)) return setError("Enter a link that starts with http:// or https://")
        const u = new URL(value)
        const base = {
          product_id: productId,
          source_url: value,
          linkable,
          refresh_interval: weekly && mode !== "url" ? ("weekly" as const) : ("never" as const),
          title: u.hostname + (u.pathname === "/" ? "" : u.pathname),
        }
        void run(
          async () => {
            const [doc] = await create.mutateAsync([
              mode === "url"
                ? { ...base, source_type: "url", refresh_interval: weekly ? "weekly" : "never" }
                : {
                    ...base,
                    source_type: mode,
                    crawl_options: { mode, max_pages: Math.min(50, Math.max(1, max)), include, exclude },
                  },
            ])
            if (mode !== "url") onCrawlStarted(doc.id)
          },
          mode === "url" ? "Learning… we'll let you know when it's ready" : "Looking for pages…",
        )
      }}
    >
      <div role="radiogroup" aria-label="Website method" className="grid grid-cols-3 gap-1 rounded-xl bg-surface p-1">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn("min-h-9 rounded-lg px-3 text-[13px] font-medium transition-[transform,background-color,color,box-shadow] duration-150 ease-out motion-safe:active:scale-[0.97]", mode === m.id ? "bg-panel text-ink shadow-sm" : "text-muted hover:text-ink")}
          >
            {m.label}
          </button>
        ))}
      </div>
      <Field label={mode === "sitemap" ? "Sitemap link" : mode === "crawl" ? "Start page" : "Page link"}>
        {(id) => (
          <Input id={id} type="url" required value={url} placeholder={mode === "sitemap" ? "https://example.com/sitemap.xml" : "https://example.com"} onChange={(e) => setUrl(e.target.value)} />
        )}
      </Field>
      <div className="divide-y rounded-2xl border">
        <label className="flex items-center justify-between gap-3 px-4 py-3.5">
          <span>
            <span className="block font-medium">Refresh weekly</span>
            <span className="text-[13px] text-muted">Pick up changes to your pages automatically.</span>
          </span>
          <Switch checked={weekly} onCheckedChange={setWeekly} />
        </label>
        <label className="flex items-center justify-between gap-3 px-4 py-3.5">
          <span>
            <span className="block font-medium">Share links in chat</span>
            <span className="text-[13px] text-muted">The agent may point visitors to these pages.</span>
          </span>
          <Switch checked={linkable} onCheckedChange={setLinkable} />
        </label>
      </div>
      {mode !== "url" && (
        <Disclosure label="Choose which pages to read" className="[&>button]:min-h-8 [&>button]:text-[13px]">
          <div className="space-y-4 pt-2 text-sm">
            <Field label="Most pages to read" hint="Up to 50.">
              {(id) => <Input id={id} type="number" min={1} max={50} value={max} onChange={(e) => setMax(Number(e.target.value))} className="w-28 tabular-nums" />}
            </Field>
            <Field label="Only these paths (optional)" hint="For example /products*. Leave empty for all.">
              {(id) => <TagInput id={id} value={include} onChange={setInclude} placeholder="/products*" normalize={(r) => pathTag(r)} invalidMessage="Enter a path" />}
            </Field>
            <Field label="Skip these paths">
              {(id) => <TagInput id={id} value={exclude} onChange={setExclude} placeholder="/blog*" normalize={(r) => pathTag(r)} invalidMessage="Enter a path" />}
            </Field>
          </div>
        </Disclosure>
      )}
      <Tip>
        {mode !== "url" && "You review the list of pages before anything is learned. "}
        Product, pricing, FAQ and case study pages help most.
      </Tip>
      <Footer error={error} busy={busy} label={mode === "url" ? "Learn this page" : "Find pages"} />
    </form>
  )
}

/* ---------- text ---------- */

function TextTab({ productId, onDone }: TabProps) {
  const create = useCreateDocuments()
  const { error, setError, busy, run } = useSubmit(onDone)
  const [title, setTitle] = useState("")
  const [text, setText] = useState("")
  return (
    <form
      className={formClass}
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim() || !text.trim()) return setError("Enter a title and some text.")
        void run(async () => void (await create.mutateAsync([{ source_type: "text", title: title.trim(), content: text.trim(), product_id: productId }])))
      }}
    >
      <Field label="Title">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field label="Text" hint="Markdown is fine.">
        {(id) => <Textarea id={id} rows={12} value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <p className="text-xs tabular-nums text-muted" aria-live="polite">
        {text.length} characters
        {text.length > 0 && text.length < 200 && ". Short notes work, but more detail gives better answers."}
      </p>
      <Footer error={error} busy={busy} label="Add text" />
    </form>
  )
}

/* ---------- Q&A ---------- */

function QaTab({ productId, onDone, request, goCsv }: TabProps & { goCsv: () => void }) {
  const create = useCreateDocuments()
  const { error, setError, busy, run } = useSubmit(onDone)
  const [question, setQuestion] = useState(request.question ?? "")
  const [phrasings, setPhrasings] = useState<string[]>(request.phrasings ?? [])
  const [answer, setAnswer] = useState(request.answer ?? "")
  return (
    <form
      className={formClass}
      onSubmit={(e) => {
        e.preventDefault()
        if (!question.trim() || !answer.trim()) return setError("Enter a question and an answer.")
        void run(async () => void (await create.mutateAsync([{ source_type: "qa", title: question.trim(), questions: phrasings, content: answer.trim(), product_id: productId }])))
      }}
    >
      <Field label="Question">{(id) => <Input id={id} value={question} onChange={(e) => setQuestion(e.target.value)} />}</Field>
      <Field label="Other ways people ask this" hint="Press Enter after each one.">
        {(id) => <TagInput id={id} value={phrasings} onChange={setPhrasings} placeholder="Is there a free trial?" normalize={(r) => r} invalidMessage="Enter a question" />}
      </Field>
      <Field label="Answer">{(id) => <Textarea id={id} rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
      <button type="button" onClick={goCsv} className="min-h-8 self-start text-[13px] text-muted underline hover:text-ink">
        Import many from CSV
      </button>
      <Footer error={error} busy={busy} label="Add Q&A" />
    </form>
  )
}

/* ---------- template ---------- */

function TemplateTab({ productId, products, onDone, request }: TabProps) {
  const create = useCreateDocuments()
  const { error, setError, busy, run } = useSubmit(onDone)
  const topics = productId ? PRODUCT_TOPICS : BUSINESS_TOPICS
  const [topic, setTopic] = useState(request.topic && topics.some((t) => t.key === request.topic) ? request.topic : topics[0].key)
  const current = topics.some((t) => t.key === topic) ? topic : topics[0].key
  const [values, setValues] = useState<Record<string, string>>({})
  const product = products.find((p) => p.id === productId)
  const tpl = TEMPLATES[current]
  const filled = tpl.fields.some((f) => values[`${current}.${f.key}`]?.trim())

  return (
    <form
      className={formClass}
      onSubmit={(e) => {
        e.preventDefault()
        if (!filled) return setError("Fill in at least one field.")
        const own = Object.fromEntries(tpl.fields.map((f) => [f.key, values[`${current}.${f.key}`] ?? ""]))
        const { title, content } = composeTemplate(current, own, product?.name ?? null)
        void run(async () => void (await create.mutateAsync([{ source_type: "template", title, content, topics: [current], product_id: productId }])))
      }}
    >
      <Field label="Topic">
        {(id) => <Select id={id} value={current} onValueChange={setTopic} options={topics.map((t) => ({ value: t.key, label: t.title }))} />}
      </Field>
      {tpl.fields.map((f) => (
        <Field key={`${current}.${f.key}`} label={f.label}>
          {(id) =>
            f.long ? (
              <Textarea id={id} rows={3} placeholder={f.placeholder} value={values[`${current}.${f.key}`] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [`${current}.${f.key}`]: e.target.value }))} />
            ) : (
              <Input id={id} placeholder={f.placeholder} value={values[`${current}.${f.key}`] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [`${current}.${f.key}`]: e.target.value }))} />
            )
          }
        </Field>
      ))}
      <Footer error={error} busy={busy} label="Save and learn" />
    </form>
  )
}

/* ---------- CSV ---------- */

type CsvRow = { line: number; question: string; phrasings: string[]; answer: string; productId: string | null; error: string | null }

const CSV_TEMPLATE = "question,other_phrasings,answer,product\n\"Do you offer a free trial?\",\"Is there a trial?|Can I try it first?\",\"Yes, 14 days free, no card needed.\",\n"

function CsvTab({ products, onDone }: TabProps) {
  const create = useCreateDocuments()
  const { error, setError, busy, run } = useSubmit(onDone)
  const [rows, setRows] = useState<CsvRow[]>([])
  const [name, setName] = useState("")
  const good = useMemo(() => rows.filter((r) => !r.error), [rows])

  function parse(file: File) {
    setName(file.name)
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (res) => {
        if (!res.meta.fields?.includes("question") || !res.meta.fields.includes("answer")) {
          setRows([])
          return setError("This CSV needs 'question' and 'answer' columns. Download the template to see the format.")
        }
        setError(null)
        setRows(
          res.data.map((r, i) => {
            const productName = (r.product ?? "").trim()
            const product = productName ? products.find((p) => p.name.toLowerCase() === productName.toLowerCase()) : null
            const q = (r.question ?? "").trim()
            const a = (r.answer ?? "").trim()
            return {
              line: i + 2,
              question: q,
              answer: a,
              phrasings: (r.other_phrasings ?? "").split("|").map((s) => s.trim()).filter(Boolean),
              productId: product?.id ?? null,
              error: !q ? "Missing question" : !a ? "Missing answer" : productName && !product ? `Unknown product "${productName}"` : null,
            }
          }),
        )
      },
      error: () => setError("We couldn't read that file."),
    })
  }

  return (
    <form
      className={formClass}
      onSubmit={(e) => {
        e.preventDefault()
        if (!good.length) return setError("There are no valid rows to import.")
        void run(
          async () =>
            void (await create.mutateAsync(good.map((r) => ({ source_type: "csv", title: r.question, questions: r.phrasings, content: r.answer, product_id: r.productId })))),
        )
      }}
    >
      <DropZone title="Choose a CSV or drop it here" hint={name || "Needs question and answer columns"} accept=".csv,text/csv" onFiles={(files) => files[0] && parse(files[0])} />
      <Tip>
        <a className="font-medium text-brand underline" download="knowledge-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}>
          Download the template
        </a>
        . Columns: question, other_phrasings (separate with |), answer, product (name, or blank for whole business).
      </Tip>
      {rows.length > 0 && (
        <div className="shrink-0 overflow-x-auto rounded-2xl border">
          <p className="border-b px-3 py-2 text-[13px] text-muted">
            {name}: {good.length} ready, {rows.length - good.length} with problems
          </p>
          <table className="w-full text-left text-[13px]">
            <thead className="text-xs text-muted">
              <tr>
                <th className="px-3 py-1.5 font-medium">Row</th>
                <th className="px-3 py-1.5 font-medium">Question</th>
                <th className="px-3 py-1.5 font-medium">Applies to</th>
                <th className="px-3 py-1.5 font-medium">Check</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.line} className="border-t">
                  <td className="px-3 py-1.5 tabular-nums">{r.line}</td>
                  <td className="max-w-[16rem] truncate px-3 py-1.5">{r.question || "(empty)"}</td>
                  <td className="px-3 py-1.5">{r.productId ? (products.find((p) => p.id === r.productId)?.name ?? "") : "Whole business"}</td>
                  <td className={cn("px-3 py-1.5", r.error ? "text-danger" : "text-emerald-700")}>{r.error ?? "OK"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Footer error={error} busy={busy} label={good.length ? `Import ${good.length} Q&A${good.length > 1 ? "s" : ""}` : "Import"} disabled={!good.length} />
    </form>
  )
}
