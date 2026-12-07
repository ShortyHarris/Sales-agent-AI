import { Check, Plus } from "@/components/icons"
import { Input } from "@/components/ui/input"
import { accentColors, isHexColor, toSixDigitHex, WIDGET_COLORS } from "@/lib/color"
import { cn } from "@/lib/utils"

const swatch = "relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full ring-offset-2 ring-offset-panel transition-[transform,box-shadow] duration-150 ease-out motion-safe:active:scale-95"

/** Swatches first, because most owners don't know colour codes. The code stays for those with a brand colour. */
export function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const current = value.toLowerCase()
  const custom = !WIDGET_COLORS.some((c) => c.value === current)
  const { accent, foreground } = accentColors(value)
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium">Color</legend>
      <div className="flex flex-wrap items-center gap-3">
        {WIDGET_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.name}
            aria-label={c.name}
            aria-pressed={current === c.value}
            onClick={() => onChange(c.value)}
            style={{ backgroundColor: c.value }}
            className={cn(swatch, current === c.value && "ring-2 ring-ink")}
          >
            {current === c.value && <Check aria-hidden className="size-4 text-white" />}
          </button>
        ))}
        {/* The browser's own picker, sitting invisibly on top of the circle. */}
        <label
          title="Pick your own"
          style={custom && isHexColor(value) ? { backgroundColor: accent, color: foreground } : undefined}
          className={cn(swatch, "border focus-within:ring-2 focus-within:ring-brand", custom ? "ring-2 ring-ink" : "text-muted hover:bg-surface")}
        >
          {custom ? <Check aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
          <input type="color" aria-label="Pick your own color" value={toSixDigitHex(value)} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
      </div>
      <label className="flex items-center gap-2 text-[13px] text-muted">
        Color code
        <Input className="w-28 font-mono" value={value} maxLength={7} spellCheck={false} onChange={(e) => {
          const next = e.target.value.trim()
          // A pasted "0056d2" is the same colour with the # left off.
          onChange(/^[0-9a-f]{6}$/i.test(next) ? `#${next}` : next)
        }} />
      </label>
    </fieldset>
  )
}
