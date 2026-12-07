import { AlertCircle, CheckCircle2, Globe } from "@/components/icons"
import type { SiteReading } from "./useSiteReading"

export function ReadingStatus({ reading }: { reading: SiteReading }) {
  const { phase, host, learned, total } = reading
  if (phase === "none") return null
  const Icon = phase === "done" ? CheckCircle2 : phase === "failed" ? AlertCircle : Globe
  const text =
    phase === "finding"
      ? `Looking for pages on ${host}`
      : phase === "reading"
        ? `Reading ${host}: ${learned} of ${total} pages`
        : phase === "done"
          ? `Finished reading ${host}`
          : (reading.error ?? `We could not read ${host}. You can try again from Knowledge.`)
  const working = phase === "finding" || phase === "reading"
  return (
    <div role="status" className="rounded-xl border bg-panel p-3">
      <p className="flex items-start gap-2 text-[13px]">
        <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${phase === "failed" ? "text-danger" : "text-brand"} ${working ? "motion-safe:animate-pulse" : ""}`} />
        <span className="min-w-0 break-words">{text}</span>
      </p>
      {working && (
        <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${total ? Math.max(8, (learned / total) * 100) : 8}%` }} />
        </div>
      )}
    </div>
  )
}
