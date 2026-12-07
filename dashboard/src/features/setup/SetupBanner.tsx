// A slim blue strip across the top of the app until setup is finished. Tapping it shows how far along the owner is.
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "framer-motion"
import { useState } from "react"
import { Link } from "react-router-dom"
import { Check, ChevronRight } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { useDocs } from "@/features/agent/knowledge/hooks"
import { useLeadSetup } from "@/features/agent/leads/useLeadSetup"
import { useProducts } from "@/features/agent/useProducts"
import { useAccount } from "@/features/auth/AccountProvider"
import { cn } from "@/lib/utils"

/** A small white ring showing the share of steps done. */
function Ring({ done, total }: { done: number; total: number }) {
  return (
    <svg aria-hidden viewBox="0 0 36 36" className="size-5 shrink-0 -rotate-90">
      <circle cx="18" cy="18" r="15" fill="none" strokeWidth="5" className="stroke-white/30" />
      <circle cx="18" cy="18" r="15" fill="none" strokeWidth="5" strokeLinecap="round" pathLength={total} strokeDasharray={`${done} ${total}`} className={cn("transition-[stroke-dasharray] duration-300 ease-out motion-reduce:transition-none", done ? "stroke-white" : "stroke-transparent")} />
    </svg>
  )
}

export function SetupBanner() {
  const { account } = useAccount()
  // Test chats look the same as real ones, so nothing saved can show the chat is installed: the owner says so.
  const installedKey = `chat-installed:${account.id}`
  const [installed, setInstalled] = useState(() => localStorage.getItem(installedKey) === "1")
  const [open, setOpen] = useState(false)
  const docs = useDocs().data
  const products = useProducts().data
  const lead = useLeadSetup().data
  const reduce = useReducedMotion()

  if (!docs || !products || !lead) return null
  const steps = [
    {
      label: "Teach your agent about your business",
      why: "So it answers from your own pages and documents.",
      done: docs.some((d) => d.status === "indexed"),
      to: "/agent/knowledge?add=website",
      action: "Add knowledge",
    },
    { label: "Add what you sell", why: "So it can recommend the right thing and its price.", done: products.length > 0, to: "/agent/products?add=1", action: "Add product" },
    { label: "Say who your customers are", why: "So it can tell you who is ready to buy.", done: Boolean(lead.settings.who_we_serve), to: "/agent/leads", action: "Set up leads" },
    { label: "Put the chat on your website", why: "So visitors can start talking to it.", done: installed, to: "/settings/install", action: "Get the code" },
  ]
  const done = steps.filter((s) => s.done).length
  const next = steps.find((s) => !s.done)

  function markInstalled() {
    localStorage.setItem(installedKey, "1")
    setInstalled(true)
  }

  return (
    <LazyMotion features={domAnimation} strict>
      {/* It arrives once the data has loaded and leaves when setup is done, so it slides rather than shoving the page. */}
      <AnimatePresence>
        {next && (
          <m.div
            className="shrink-0 overflow-hidden"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
      <button
        type="button"
        data-setup-strip
        onClick={() => setOpen(true)}
        className="group flex h-10 w-full shrink-0 items-center justify-center gap-2.5 bg-brand px-4 text-[13px] text-white transition-colors duration-150 hover:bg-brand-deep active:bg-[#00337a] focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        <Ring done={done} total={steps.length} />
        <span className="truncate font-semibold">Finish setting up your agent</span>
        <span className="shrink-0 tabular-nums text-white/80">
          {done} of {steps.length} done
        </span>
        <span className="hidden truncate text-white/80 md:inline">· Next: {next.label.toLowerCase()}</span>
        <span className="ml-1 flex shrink-0 items-center gap-1 font-semibold underline-offset-4 group-hover:underline">
          <span className="hidden sm:inline">Continue</span>
          <ChevronRight aria-hidden className="size-4 transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-0.5" />
        </span>
      </button>
          </m.div>
        )}
      </AnimatePresence>

      <Dialog title="Finish setting up" description={`${done} of ${steps.length} done. Your agent sells better with each one.`} open={open} onOpenChange={setOpen}>
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-brand transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
        <ol className="mt-4 space-y-2">
          {steps.map((step, i) => {
            const current = step === next
            return (
              <li
                key={step.label}
                style={{ animationDelay: `${i * 40}ms` }}
                className={cn("flex gap-3 rounded-xl border p-3 duration-200 ease-out animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-both", current && "border-brand bg-sky/40")}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
                    step.done ? "border-brand bg-brand text-white" : current ? "border-brand text-brand" : "text-muted",
                  )}
                >
                  {step.done ? <Check aria-label="Done" className="size-3.5" /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("font-medium", step.done && "text-muted")}>{step.label}</p>
                  {!step.done && (
                    <>
                      <p className="text-[13px] text-muted">{step.why}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Button asChild size="sm" variant={current ? "default" : "outline"}>
                          <Link to={step.to} onClick={() => setOpen(false)}>
                            {step.action}
                          </Link>
                        </Button>
                        {step.to === "/settings/install" && (
                          <Button size="sm" variant="ghost" onClick={markInstalled}>
                            I have added it
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </Dialog>
    </LazyMotion>
  )
}
