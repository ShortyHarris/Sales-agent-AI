import { RotateCcw } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { Note } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"

export function TestTab() {
  const { account } = useAccount()
  const [run, setRun] = useState(0)
  // The widget has no unload, so it runs in its own page: leaving this tab removes it cleanly.
  const src = `/widget-preview.html?key=${encodeURIComponent(account.widget_key)}`
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        <p>This is your real widget. Chat with it as a visitor would.</p>
        <Note>Test chats are real conversations. They show in your inbox, count in your numbers and use your monthly spend.</Note>
        {account.paused && <Note>This account is paused, so the agent may not reply.</Note>}
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Ask about a product and its price.</li>
          <li>Share an email to create a lead.</li>
          <li>Ask something it should not know to create a gap.</li>
        </ul>
        <Button asChild variant="outline" size="sm">
          <Link to="/inbox">Open inbox</Link>
        </Button>
      </div>
      <Card className="overflow-hidden">
        <CardHeader
          title="Live widget"
          action={
            <Button size="sm" variant="ghost" onClick={() => setRun(run + 1)}>
              <RotateCcw />
              Reload
            </Button>
          }
        />
        <iframe key={run} title="Live widget test" src={src} className="h-[680px] w-full" allow="clipboard-write" />
      </Card>
    </div>
  )
}
