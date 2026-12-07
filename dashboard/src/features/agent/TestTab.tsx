import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, RotateCcw } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { useProducts } from "./useProducts"

type Widget = { reset?: () => void; open?: () => void }

export function TestTab() {
  const { account } = useAccount()
  const frame = useRef<HTMLIFrameElement>(null)
  const [run, setRun] = useState(0)
  const product = useProducts().data?.find((p) => p.active)
  // The widget has no unload, so it runs in its own page: leaving this tab removes it cleanly.
  const src = `/widget-preview.html?key=${encodeURIComponent(account.widget_key)}`

  // Reloading the frame would bring the same chat back, so ask the widget to forget it.
  function newConversation() {
    const widget = (frame.current?.contentWindow as (Window & { SalesAgent?: Widget }) | null | undefined)?.SalesAgent
    if (!widget?.reset) return setRun(run + 1)
    widget.reset()
    widget.open?.()
  }

  const prompts = [
    product ? `How much is ${product.name}?` : "What do you sell, and what does it cost?",
    "Can someone contact me? My email is me@example.com",
    "I would like to speak to a person.",
    "Ask something it cannot know, to see how it handles that.",
  ]

  return (
    <div className="grid items-start gap-5 xl:grid-cols-3">
      <Card className="min-w-0 xl:col-span-2">
        <CardHeader
          title="Your agent, as visitors see it"
          action={
            !account.paused && (
              <Button size="sm" variant="outline" onClick={newConversation}>
                <RotateCcw />
                New conversation
              </Button>
            )
          }
        />
        {account.paused ? (
          <p role="status" className="flex items-center justify-center gap-2 px-6 py-16 text-center">
            <AlertTriangle aria-hidden className="size-5 shrink-0 text-warning" />
            Your agent is paused, so the chat does not appear anywhere.
          </p>
        ) : (
          <iframe ref={frame} key={run} title="Live widget test" src={src} className="block h-[min(680px,calc(100dvh-12rem))] min-h-[480px] w-full" allow="clipboard-write" />
        )}
      </Card>
      <div className="min-w-0 space-y-5">
        <Card>
          <CardHeader title="Things to try" />
          <ul className="divide-y">
            {prompts.map((prompt) => (
              <li key={prompt} className="px-4 py-3">
                {prompt}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-3 p-4 text-[13px]">
          <p className="text-muted">These are real conversations. They appear in your inbox, count in your numbers and use your monthly spend.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/inbox">Open inbox</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/agent/knowledge?try=1">Practise privately instead</Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
