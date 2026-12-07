import { ArrowUp } from "@/components/icons"
import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import { Field, FormError, Note } from "@/components/FormBits"
import { TagInput } from "@/components/TagInput"
import { useToast } from "@/components/Toast"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAccount } from "@/features/auth/AccountProvider"
import { accentColors } from "@/lib/color"
import { cn } from "@/lib/utils"
import type { AddRequest } from "./AddSheet"
import { previewAsk, runExam, type PreviewAnswer } from "./api"
import { timeAgo } from "./bits"
import { useDeleteExamQuestion, useInvalidateKnowledge, useSaveExamQuestion } from "./hooks"
import type { Doc, ExamQuestion } from "./model"

type Turn = { question: string; result?: PreviewAnswer; error?: string }

type Props = {
  open: boolean
  tab: "chat" | "exam"
  onTab: (t: "chat" | "exam") => void
  onOpenChange: (open: boolean) => void
  productId: string | null
  docs: Doc[]
  exam: ExamQuestion[]
  onPreview: (d: Doc) => void
  onAdd: (r: Omit<AddRequest, "nonce">) => void
}

const STARTERS = ["How much does it cost?", "Do you offer refunds?", "How do I get started?"]

export function TryItDrawer({ open, tab, onTab, onOpenChange, productId, docs, exam, onPreview, onAdd }: Props) {
  const { account } = useAccount()
  return (
    // Laid out like the live widget, so a practice chat feels like what visitors get.
    <Dialog title="Ask your agent" open={open} onOpenChange={onOpenChange} side="right" className="w-full pt-0 sm:w-[560px] [&>button]:right-3 [&>button]:top-4">
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-2.5 border-b py-3 pl-4 pr-14">
          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-surface font-semibold">
            {account.widget_logo_url ? <img src={account.widget_logo_url} alt="" className="size-full object-cover" /> : (account.name.trim()[0] ?? "A").toUpperCase()}
          </span>
          <div className="min-w-0 leading-tight">
            <h2 className="truncate font-sans text-[15px] font-medium">{account.name}</h2>
            <p className="text-[13px] text-muted">Private practice chat</p>
          </div>
        </header>
        <Tabs value={tab} onValueChange={(v) => onTab(v as "chat" | "exam")} className="flex min-h-0 flex-1 flex-col">
          <TabsList className="shrink-0 px-4">
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="exam">Exam{exam.length > 0 && <span className="ml-1.5 tabular-nums text-muted">{exam.length}</span>}</TabsTrigger>
          </TabsList>
          {/* Kept mounted, so the conversation survives a look at the exam. */}
          <TabsContent value="chat" forceMount className="flex min-h-0 flex-1 flex-col pt-0 data-[state=inactive]:hidden">
            <Chat productId={productId} docs={docs} onPreview={onPreview} onAdd={(r) => { onOpenChange(false); onAdd(r) }} />
          </TabsContent>
          <TabsContent value="exam" className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <Exam exam={exam} />
          </TabsContent>
        </Tabs>
      </div>
    </Dialog>
  )
}

function Chat({ productId, docs, onPreview, onAdd }: Pick<Props, "productId" | "docs" | "onPreview" | "onAdd">) {
  const { account } = useAccount()
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState<number | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const { accent, foreground, needsEdge } = accentColors(account.widget_color)
  const paint = { backgroundColor: accent, color: foreground, boxShadow: needsEdge ? "inset 0 0 0 1px #e6e8eb" : undefined }
  const scrollToEnd = () => setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50)

  async function send(asked = text) {
    const question = asked.trim()
    if (!question || busy) return
    setText("")
    setBusy(true)
    setTurns((t) => [...t, { question }])
    const i = turns.length
    scrollToEnd()
    try {
      const result = await previewAsk(account.id, question, productId)
      setTurns((t) => t.map((x, j) => (j === i ? { ...x, result } : x)))
    } catch (e) {
      setTurns((t) => t.map((x, j) => (j === i ? { ...x, error: e instanceof Error ? e.message : "Something went wrong." } : x)))
    } finally {
      setBusy(false)
      scrollToEnd()
    }
  }

  const bubble = "w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-[22px] px-4 py-2.5 text-[15px] leading-normal"
  const enter = "duration-200 ease-out animate-in fade-in-0 motion-safe:slide-in-from-bottom-1"

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pb-2 pt-5" aria-live="polite">
        <p className={cn(bubble, "bg-surface")}>Hi! How can I help you with {account.name}?</p>
        {turns.map((t, i) => (
          <div key={i} className="space-y-3">
            <div className={cn(bubble, enter, "ml-auto")} style={paint}>{t.question}</div>
            {t.error ? (
              <p role="alert" className="text-[13px] text-danger">{t.error}</p>
            ) : !t.result ? (
              <div className={cn(bubble, "flex gap-1 bg-surface py-4")} role="status" aria-label="Thinking">
                {[0, 150, 300].map((delay) => <span key={delay} className="size-1.5 rounded-full bg-muted motion-safe:animate-pulse" style={{ animationDelay: `${delay}ms` }} />)}
              </div>
            ) : (
              <div className="max-w-[92%] space-y-2">
                <p className={cn(bubble, enter, "max-w-full bg-surface")}>{t.result.answer}</p>
                {t.result.sources.length > 0 ? (
                  <ul className="flex flex-wrap gap-1" aria-label="Sources used">
                    {t.result.sources.map((s) => {
                      const doc = docs.find((d) => d.id === s.document_id)
                      return (
                        <li key={s.document_id}>
                          <button type="button" disabled={!doc} onClick={() => doc && onPreview(doc)} className="max-w-[14rem] truncate rounded-md bg-surface px-1.5 py-0.5 text-xs text-muted transition-[transform,background-color,color,border-color] duration-150 ease-out motion-safe:active:scale-[0.97] hover:text-ink disabled:opacity-60">{s.title}</button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-muted">No sources used. Your agent may not know this yet.</p>
                )}
                <div className="flex gap-3 text-xs">
                  <button type="button" className="min-h-8 underline text-muted hover:text-ink" onClick={() => onAdd({ tab: "qa", question: t.question, productId })}>Not right?</button>
                  <button type="button" className="min-h-8 underline text-muted hover:text-ink" onClick={() => setSaving(saving === i ? null : i)}>Save as exam question</button>
                </div>
                {saving === i && <SaveExam question={t.question} productId={productId} onDone={() => setSaving(null)} />}
              </div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      {turns.length === 0 && (
        <div className="flex flex-col items-end gap-2 px-4 pt-2">
          {STARTERS.map((q) => (
            <button key={q} type="button" onClick={() => void send(q)} className="rounded-full border px-3.5 py-2 text-sm font-medium transition-[transform,background-color] duration-150 ease-out hover:bg-surface motion-safe:active:scale-[0.97]">{q}</button>
          ))}
        </div>
      )}
      <form className="mx-3.5 mt-2 flex items-center gap-2 rounded-full border py-1.5 pl-4 pr-1.5 transition-colors duration-150 focus-within:border-ink/40" onSubmit={(e) => { e.preventDefault(); void send() }}>
        <input aria-label="Your question" placeholder="Ask a question…" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted focus-visible:outline-none sm:text-[15px]" />
        <button type="submit" aria-label="Send" disabled={busy || !text.trim()} style={paint} className="flex size-9 shrink-0 items-center justify-center rounded-full transition-[transform,opacity] duration-150 ease-out disabled:opacity-35 motion-safe:enabled:active:scale-95"><ArrowUp className="size-4" /></button>
      </form>
      <p className="px-4 py-2.5 text-center text-xs text-muted">Not shown in your inbox and not counted in your spend.</p>
    </div>
  )
}

function SaveExam({ question, productId, onDone }: { question: string; productId: string | null; onDone: () => void }) {
  const save = useSaveExamQuestion()
  const toast = useToast()
  const [words, setWords] = useState<string[]>([])
  return (
    <div className="space-y-2 rounded-xl border p-3">
      <Field label="Answer must mention" hint="Words or numbers a good answer includes, like $49 or 30 days.">
        {(id) => <TagInput id={id} value={words} onChange={setWords} placeholder="Add a keyword" normalize={(r) => r} invalidMessage="Enter a word" />}
      </Field>
      <FormError error={save.error} />
      <div className="flex justify-end">
        <Button size="sm" disabled={save.isPending} onClick={() => save.mutate({ question, must_mention: words, product_id: productId }, { onSuccess: () => { toast("Saved to your exam"); onDone() } })}>Save</Button>
      </div>
    </div>
  )
}

function Exam({ exam }: { exam: ExamQuestion[] }) {
  const { account } = useAccount()
  const save = useSaveExamQuestion()
  const del = useDeleteExamQuestion()
  const refresh = useInvalidateKnowledge()
  const toast = useToast()
  const [q, setQ] = useState("")
  const [words, setWords] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const graded = exam.filter((x) => x.last_result)
  const passed = graded.filter((x) => x.last_result === "pass").length

  async function run() {
    setRunning(true)
    setError(null)
    try {
      const res = await runExam(account.id)
      refresh()
      toast(`Exam done: ${Math.round(res.score * 100)}%`, "success")
    } catch (e) {
      setError(e)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="tabular-nums text-muted">{graded.length ? `${passed} of ${graded.length} passed` : "Not taken yet"}</p>
        <Button size="sm" disabled={running || exam.length === 0} onClick={() => void run()}>{running ? "Running" : "Run exam"}</Button>
      </div>
      <FormError error={error} />
      {exam.length === 0 && <Note>An exam is a set of questions your agent must always get right. Add 3 to start.</Note>}
      <ul className="space-y-2">
        {exam.map((x) => (
          <li key={x.id} className="rounded-xl border p-3">
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 break-words font-medium">{x.question}</p>
              <Badge variant={x.last_result === "pass" ? "success" : x.last_result === "fail" ? "danger" : "outline"}>
                {x.last_result === "pass" ? "Pass" : x.last_result === "fail" ? "Fail" : "Not run"}
              </Badge>
            </div>
            {x.must_mention.length > 0 && <p className="mt-1 text-xs text-muted">Must mention: {x.must_mention.join(", ")}</p>}
            {x.last_answer && <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-surface p-2 text-[13px]">{x.last_answer}</p>}
            <div className="mt-1 flex items-center justify-between text-xs text-muted">
              <span>{x.last_run_at ? `Last run ${timeAgo(x.last_run_at)}` : ""}</span>
              <button type="button" className="min-h-8 underline hover:text-ink" onClick={() => del.mutate(x.id)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="space-y-2 border-t pt-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!q.trim()) return
          save.mutate({ question: q.trim(), must_mention: words }, { onSuccess: () => { setQ(""); setWords([]) } })
        }}
      >
        <Field label="Add an exam question">{(id) => <Input id={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Do you offer a free trial?" />}</Field>
        <Field label="Answer must mention">{(id) => <TagInput id={id} value={words} onChange={setWords} placeholder="14 days" normalize={(r) => r} invalidMessage="Enter a word" />}</Field>
        <FormError error={save.error} />
        <div className="flex justify-end"><Button type="submit" size="sm" disabled={save.isPending || !q.trim()}>Add question</Button></div>
      </form>
      <p className="text-xs text-muted"><Link className="underline" to="/agent/test">Want the real widget instead?</Link></p>
    </div>
  )
}
