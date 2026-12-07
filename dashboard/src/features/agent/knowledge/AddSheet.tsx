import { DEFAULT_EXCLUDES } from "./crawl"
import { FileUp, Globe, ListChecks, MessageSquareQuote, Table2, Type, X, type LucideIcon } from "@/components/icons"
import Papa from "papaparse"
import { useMemo, useRef, useState, type DragEvent } from "react"
import { Field, FormError, Note } from "@/components/FormBits"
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

const METHODS: { id: AddTab; label: string; hint: string; Icon: LucideIcon }[] = [
  { id: "upload", label: "Upload files", hint: "PDF, DOCX, TXT, MD, CSV", Icon: FileUp },
  { id: "website", label: "Website", hint: "One page, a crawl or a sitemap", Icon: Globe },
  { id: "text", label: "Write or paste", hint: "Notes, policies, scripts", Icon: Type },
  { id: "qa", label: "Q&A", hint: "A fixed answer to a question", Icon: MessageSquareQuote },
  { id: "template", label: "Guided template", hint: "We ask, you fill in", Icon: ListChecks },
  { id: "csv", label: "Import CSV", hint: "Many Q&As at once", Icon: Table2 },
]

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: AddRequest
  products: Product[]
  onCrawlStarted: (documentId: string) => void
}

export function AddSheet({ open, onOpenChange, request, products, onCrawlStarted }: Props) {
  const [tab, setTab] = useState<AddTab>(request.tab ?? "upload")
  const [productId, setProductId] = useState<string | null>(request.productId ?? null)
  const active = products.filter((p) => p.active)
  const scopeOptions = [{ value: "none", label: "Whole business" }, ...active.map((p) => ({ value: p.id, label: p.name }))]
  const done = () => onOpenChange(false)
  const shared = { productId, products: active, onDone: done, request }

  return (
    <Dialog title="Add knowledge" open={open} onOpenChange={onOpenChange} side="right" className="w-full sm:w-[600px]">
      <div className="flex min-h-full flex-col gap-5 p-5 pt-10">
        <header>
          <h2 className="type-heading">Add knowledge</h2>
          <p className="text-muted">Pick a way to teach your agent. It learns within about a minute.</p>
        </header>

        <div role="radiogroup" aria-label="How do you want to add it?" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {METHODS.map(({ id, label, hint, Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={tab === id}
              // Opens with the focus on the chosen way, not on whichever comes first.
              autoFocus={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "flex min-h-[72px] flex-col items-start gap-1 rounded-xl border p-3 text-left transition-[transform,background-color,border-color] duration-150 ease-out hover:bg-surface motion-safe:active:scale-[0.98]",
                tab === id && "border-ink bg-surface",
              )}
            >
              <Icon className="size-4" aria-hidden />
              <span className="font-medium leading-tight">{label}</span>
              <span className="text-xs leading-tight text-muted">{hint}</span>
            </button>
          ))}
        </div>

        <Field label="Applies to" hint="Choose one product, or the whole business.">
          {(id) => <Select id={id} value={productId ?? "none"} onValueChange={(v) => setProductId(v === "none" ? null : v)} options={scopeOptions} />}
        </Field>

        <div className="flex-1">
          {tab === "upload" && <UploadTab {...shared} />}
          {tab === "website" && <WebsiteTab {...shared} onCrawlStarted={(id) => { done(); onCrawlStarted(id) }} />}
          {tab === "text" && <TextTab {...shared} />}
          {tab === "qa" && <QaTab {...shared} goCsv={() => setTab("csv")} />}
          {tab === "template" && <TemplateTab {...shared} />}
          {tab === "csv" && <CsvTab {...shared} />}
        </div>
      </div>
    </Dialog>
  )
}

type TabProps = { productId: string | null; products: Product[]; onDone: () => void; request: AddRequest }

const Tip = ({ children }: { children: React.ReactNode }) => <Note>{children}</Note>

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

function Submit({ busy, label, disabled }: { busy: boolean; label: string; disabled?: boolean }) {
  return (
    <div className="flex justify-end pt-1">
      <Button type="submit" disabled={busy || disabled}>
        {busy ? "Adding" : label}
      </Button>
    </div>
  )
}

/* ---------- upload ---------- */

type Queued = { key: string; file: File; productId: string | null; error: string | null }

function UploadTab({ productId, products, onDone, request }: TabProps) {
  const { account } = useAccount()
  const { error, setError, busy, run } = useSubmit(onDone)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [queue, setQueue] = useState<Queued[]>(() => (request.files ?? []).map((f, i) => toQueued(f, productId, i)))
  const options = [{ value: "none", label: "Whole business" }, ...products.map((p) => ({ value: p.id, label: p.name }))]

  function add(files: File[]) {
    setQueue((q) => [...q, ...files.slice(0, MAX_FILES - q.length).map((f, i) => toQueued(f, productId, q.length + i))])
    if (queue.length + files.length > MAX_FILES) setError(`You can add up to ${MAX_FILES} files at once.`)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    add([...e.dataTransfer.files])
  }
  const valid = queue.filter((q) => !q.error)

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid.length) return setError("Add at least one file.")
        void run(async () => {
          const failures: string[] = []
          for (const q of valid) {
            try {
              await uploadKnowledgeFile(account.id, { file: q.file, productId: q.productId })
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
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cn("flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center transition-colors duration-150", over && "border-ink bg-surface")}
      >
        <FileUp className="size-5 text-muted" aria-hidden />
        <p>Drop files here, or</p>
        <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
          Browse files
        </Button>
        <p className="text-xs text-muted">Up to {MAX_FILES} files, 20 MB each. PDF, DOCX, TXT, MD, CSV.</p>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          aria-label="Choose files"
          tabIndex={-1}
          onChange={(e) => {
            add([...(e.target.files ?? [])])
            e.target.value = ""
          }}
        />
      </div>

      {queue.length > 0 && (
        <ul className="space-y-2">
          {queue.map((q) => (
            <li key={q.key} className="rounded-xl border p-3">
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
                <div className="mt-2 max-w-xs">
                  <Select
                    value={q.productId ?? "none"}
                    onValueChange={(v) => setQueue((all) => all.map((x) => (x.key === q.key ? { ...x, productId: v === "none" ? null : v } : x)))}
                    options={options}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Tip>Text PDFs work best. Scanned PDFs (images of text) can't be read yet.</Tip>
      <FormError error={error} />
      <Submit busy={busy} label={valid.length > 1 ? `Add ${valid.length} files` : "Add file"} disabled={!valid.length} />
    </form>
  )
}

const toQueued = (file: File, productId: string | null, i: number): Queued => ({ key: `${file.name}-${file.size}-${i}-${Math.random()}`, file, productId, error: validateFile(file) })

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
      className="space-y-3"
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
      <div role="radiogroup" aria-label="Website method" className="inline-flex rounded-lg border p-0.5">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn("min-h-8 rounded-md px-3 text-[13px] transition-[transform,background-color,color,border-color] duration-150 ease-out motion-safe:active:scale-[0.97]", mode === m.id ? "bg-surface text-ink" : "text-muted hover:text-ink")}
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
      {mode !== "url" && (
        <>
          <Field label="Most pages to read" hint="Up to 50. You review the list before anything is learned.">
            {(id) => <Input id={id} type="number" min={1} max={50} value={max} onChange={(e) => setMax(Number(e.target.value))} className="w-28 tabular-nums" />}
          </Field>
          <Field label="Only these paths (optional)" hint="For example /products*. Leave empty for all.">
            {(id) => <TagInput id={id} value={include} onChange={setInclude} placeholder="/products*" normalize={(r) => pathTag(r)} invalidMessage="Enter a path" />}
          </Field>
          <Field label="Skip these paths">
            {(id) => <TagInput id={id} value={exclude} onChange={setExclude} placeholder="/blog*" normalize={(r) => pathTag(r)} invalidMessage="Enter a path" />}
          </Field>
        </>
      )}
      <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
        <span>
          <span className="block font-medium">Refresh weekly</span>
          <span className="text-xs text-muted">Pick up changes to your pages automatically.</span>
        </span>
        <Switch checked={weekly} onCheckedChange={setWeekly} />
      </label>
      <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
        <span>
          <span className="block font-medium">Can be shared as a link in chat</span>
          <span className="text-xs text-muted">The agent may point visitors to these pages.</span>
        </span>
        <Switch checked={linkable} onCheckedChange={setLinkable} />
      </label>
      <Tip>Product, pricing, FAQ and case study pages help most. Blogs rarely help close a sale.</Tip>
      <FormError error={error} />
      <Submit busy={busy} label={mode === "url" ? "Learn this page" : "Find pages"} />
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
      className="space-y-3"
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
      <FormError error={error} />
      <Submit busy={busy} label="Add text" />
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
      className="space-y-3"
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
      <Tip>Use Q&A for answers that must never vary, like prices or guarantees.</Tip>
      <FormError error={error} />
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={goCsv} className="min-h-8 text-[13px] text-muted underline hover:text-ink">
          Import many from CSV
        </button>
        <Button type="submit" disabled={busy}>
          {busy ? "Adding" : "Add Q&A"}
        </Button>
      </div>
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
      className="space-y-3"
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
      <Tip>Leave out anything that doesn't apply. Empty fields are not saved.</Tip>
      <FormError error={error} />
      <Submit busy={busy} label="Save and learn" />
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
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!good.length) return setError("There are no valid rows to import.")
        void run(
          async () =>
            void (await create.mutateAsync(good.map((r) => ({ source_type: "csv", title: r.question, questions: r.phrasings, content: r.answer, product_id: r.productId })))),
        )
      }}
    >
      <p>
        <a className="underline" download="knowledge-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}>
          Download the template
        </a>
        <span className="text-muted"> Columns: question, other_phrasings (separate with |), answer, product (name, or blank for whole business).</span>
      </p>
      <Field label="CSV file">{(id) => <Input id={id} type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && parse(e.target.files[0])} />}</Field>
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border">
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
      <FormError error={error} />
      <Submit busy={busy} label={good.length ? `Import ${good.length} Q&A${good.length > 1 ? "s" : ""}` : "Import"} disabled={!good.length} />
    </form>
  )
}
