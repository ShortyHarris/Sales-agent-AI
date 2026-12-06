import { RotateCcw } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { Note } from "@/components/FormBits"
import { FormRow } from "@/components/FormLayout"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"

const PROMPTS = [
  "Ask about a product and its price.",
  "Share an email to create a lead.",
  "Ask something it should not know to create a gap.",
]

export function TestTab() {
  const { account } = useAccount()
  const [run, setRun] = useState(0)
  // The widget has no unload, so it runs in its own page: leaving this tab removes it cleanly.
  const src = `/widget-preview.html?key=${encodeURIComponent(account.widget_key)}`
  return (
    <div className="max-w-[960px] divide-y">
      <FormRow
        title="Try these"
        hint="This is your real widget. Chat with it as a visitor would."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/inbox">Open inbox</Link>
          </Button>
        }
      >
        <ol className="grid gap-2 sm:grid-cols-2">
          {PROMPTS.map((prompt, i) => (
            <li key={prompt} className="flex items-start gap-3 rounded-xl border bg-panel p-3">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold tabular-nums">
                {i + 1}
              </span>
              {prompt}
            </li>
          ))}
        </ol>
        <Note>Test chats are real conversations. They show in your inbox, count in your numbers and use your monthly spend.</Note>
        {account.paused && <Note>This account is paused, so the agent may not reply.</Note>}
      </FormRow>
      <FormRow
        title="Live widget"
        action={
          <Button size="sm" variant="outline" onClick={() => setRun(run + 1)}>
            <RotateCcw />
            Reload
          </Button>
        }
      >
        <Card>
          <iframe key={run} title="Live widget test" src={src} className="block h-[680px] w-full" allow="clipboard-write" />
        </Card>
      </FormRow>
    </div>
  )
}
