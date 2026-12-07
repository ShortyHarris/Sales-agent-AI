// Step 4: ask the agent something and see it answer from your own website.
import { useEffect, useRef, useState } from "react"
import { Send } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { previewAsk, type PreviewAnswer } from "@/features/agent/knowledge/api"
import { useAccount } from "@/features/auth/AccountProvider"
import { errorMessage } from "@/lib/format"
import { Shell } from "./Shell"
import type { SiteReading } from "./useSiteReading"

export type Turn = { question: string; result?: PreviewAnswer; error?: string }

const IDEAS = ["What do you offer?", "How much does it cost?", "How do I get started?"]

type Props = {
  turns: Turn[]
  setTurns: (update: (t: Turn[]) => Turn[]) => void
  reading: SiteReading
  onStep: (step: number) => void
}

export function TryStep({ turns, setTurns, reading, onStep }: Props) {
  const { account } = useAccount()
  const [text, setText] = useState("")
  const end = useRef<HTMLDivElement>(null)
  const busy = turns.some((t) => !t.result && !t.error)

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end", behavior: "smooth" })
  }, [turns])

  async function ask(question: string) {
    const q = question.trim()
    if (!q || busy) return
    setText("")
    const i = turns.length
    setTurns((t) => [...t, { question: q }])
    const finish = (patch: Partial<Turn>) => setTurns((t) => t.map((x, j) => (j === i ? { ...x, ...patch } : x)))
    try {
      finish({ result: await previewAsk(account.id, q, null) })
    } catch (e) {
      finish({ error: errorMessage(e) })
    }
  }

  return (
    <Shell
      step={4}
      title="Try your agent"
      subtitle="Ask what a visitor would ask. It answers from what it has learned about you."
      exitTo="/overview"
      onBack={() => onStep(3)}
      // Enter in the question box asks; with an empty box it moves on.
      onNext={() => (text.trim() ? void ask(text) : onStep(5))}
      nextLabel="Continue"
    >
      {(reading.phase === "finding" || reading.phase === "reading") && (
        <p className="rounded-lg bg-sky px-3 py-2 text-[13px] text-brand">Still reading your website, so answers get better in a few minutes.</p>
      )}
      <div className="space-y-4" aria-live="polite">
        {turns.map((t, i) => (
          <div key={i} className="space-y-2">
            <p className="ml-auto w-fit max-w-[85%] rounded-[20px] rounded-br-md bg-brand px-4 py-2.5 text-white">{t.question}</p>
            <div className="w-fit max-w-[92%] whitespace-pre-wrap break-words rounded-[20px] rounded-bl-md bg-[#f3f4f6] px-4 py-2.5 leading-relaxed">
              {t.error ? <span className="text-danger">{t.error}</span> : (t.result?.answer ?? <span className="text-muted motion-safe:animate-pulse">Thinking…</span>)}
            </div>
            {t.result && <p className="text-xs text-muted">{t.result.sources.length ? `From: ${t.result.sources.map((s) => s.title).join(", ")}` : "It has not learned this yet."}</p>}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {IDEAS.filter((q) => !turns.some((t) => t.question === q)).map((q) => (
          <Button key={q} variant="outline" size="sm" disabled={busy} onClick={() => void ask(q)}>
            {q}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Input aria-label="Your question" placeholder="Type a question" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        <Button size="icon" aria-label="Ask" className="shrink-0" disabled={busy || !text.trim()} onClick={() => void ask(text)}>
          <Send />
        </Button>
      </div>
      <div ref={end} />
      <p className="text-[13px] text-muted">Not quite right? You can teach it more at any time in the dashboard, under Train.</p>
    </Shell>
  )
}
