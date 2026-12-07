import { FileUp, Globe, Lightbulb, MessageSquareQuote, Type, type LucideIcon } from "@/components/icons"
import type { AddTab } from "./AddSheet"

const CARDS: { tab: AddTab; label: string; Icon: LucideIcon }[] = [
  { tab: "website", label: "Website", Icon: Globe },
  { tab: "upload", label: "Upload files", Icon: FileUp },
  { tab: "text", label: "Write or paste", Icon: Type },
  { tab: "qa", label: "Q&A", Icon: MessageSquareQuote },
]

const card =
  "flex min-h-[104px] flex-col items-start justify-between gap-3 rounded-2xl border bg-panel p-3.5 text-left font-medium transition-[transform,border-color] duration-150 ease-out hover:border-[#cbd0d8] motion-safe:active:scale-[0.98]"
const iconBox = "flex size-9 items-center justify-center rounded-lg bg-sky text-brand"

/** The ways to teach the agent, one tap each. */
export function AddCards({ onAdd, suggestions, onSuggestions }: { onAdd: (tab: AddTab) => void; suggestions: number; onSuggestions: () => void }) {
  return (
    <section aria-labelledby="add-knowledge">
      <h2 id="add-knowledge" className="type-title mb-2.5">Add content</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {CARDS.map(({ tab, label, Icon }) => (
          <button key={tab} type="button" className={card} onClick={() => onAdd(tab)}>
            <span className={iconBox}>
              <Icon aria-hidden className="size-5" />
            </span>
            {label}
          </button>
        ))}
        <button type="button" className={card} onClick={onSuggestions}>
          <span className={iconBox}>
            <Lightbulb aria-hidden className="size-5" />
          </span>
          <span className="flex items-center gap-2">
            Suggestions <span className="rounded-md bg-surface px-1.5 text-xs tabular-nums text-muted">{suggestions}</span>
          </span>
        </button>
      </div>
    </section>
  )
}
