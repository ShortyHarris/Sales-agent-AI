import { AlertTriangle, Check, FileText, Globe, Inbox, ListChecks, MessageSquareQuote, Network, Table2, Type, type LucideIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { STATUS, statusHint, statusOf, type Doc, type Product } from "./model"

export const TYPE_ICON: Record<string, LucideIcon> = {
  file: FileText,
  url: Globe,
  crawl: Globe,
  sitemap: Network,
  text: Type,
  qa: MessageSquareQuote,
  gap: MessageSquareQuote,
  template: ListChecks,
  csv: Table2,
  inbox_reply: Inbox,
}

export function StatusBadge({ doc }: { doc: Doc }) {
  const key = statusOf(doc)
  const hint = statusHint(doc)
  const busy = key === "reading" || key === "learning"
  return (
    <Badge
      variant={key === "attention" ? "danger" : key === "queued" ? "outline" : "default"}
      title={hint ?? undefined}
      className={cn(
        "gap-1.5",
        key === "ready" && "text-emerald-400",
        busy && "text-ink",
        key === "attention" && "text-warning",
      )}
    >
      {busy && <span aria-hidden className="size-1.5 rounded-full bg-ink motion-safe:animate-pulse" />}
      {key === "ready" && <Check aria-hidden className="size-3" />}
      {key === "attention" && <AlertTriangle aria-hidden className="size-3" />}
      {STATUS[key].label}
    </Badge>
  )
}

export const scopeName = (productId: string | null, products: Product[]) =>
  productId ? (products.find((p) => p.id === productId)?.name ?? "Product") : "Whole business"

/** Progress ring. The stroke animates between values unless reduced motion is on. */
export function Ring({ value, size = 96, stroke = 8, children, className }: { value: number; size?: number; stroke?: number; children?: React.ReactNode; className?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value))
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="text-accent transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-8 whitespace-nowrap rounded-full border px-3 text-[13px] transition-[background-color,color,border-color] duration-150 hover:bg-surface",
        active ? "border-ink bg-ink text-canvas hover:bg-ink" : "text-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  )
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "never"
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return "just now"
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" })
}
