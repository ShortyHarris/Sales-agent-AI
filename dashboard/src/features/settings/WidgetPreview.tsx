// A still copy of the live widget. Sizes, colours and icons come from the "Widget Script" workflow
// (n8n/Widget Script.json), so change this when the widget changes.
import type { ReactNode } from "react"
import { accentColors } from "@/lib/color"

type Props = { name: string; color: string; logoUrl: string | null }

const DEFAULT_MARK = "/images/widget-logo-default.png"

const Icon = ({ size = 20, width = 2, children }: { size?: number; width?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)

export function WidgetPreview({ name, color, logoUrl }: Props) {
  const { accent, foreground, needsEdge } = accentColors(color)
  const edge = needsEdge ? "inset 0 0 0 1px #e6e8eb" : undefined
  const paint = { backgroundColor: accent, color: foreground, boxShadow: edge }
  // Light colours can't be read as text on white, so the widget's chips fall back to ink.
  const chip = needsEdge ? "#111318" : accent
  const business = name.trim() || "Your business"
  const bubble = "w-fit max-w-[85%] rounded-[22px] px-4 py-[11px] text-[15px] leading-normal"
  return (
    <div className="space-y-3 rounded-2xl bg-surface p-4 xl:sticky xl:top-0" aria-label="Widget preview" role="img">
      <div className="mx-auto flex h-[540px] max-w-[368px] flex-col overflow-hidden rounded-3xl border border-[#e6e8eb] bg-white text-left text-[#111318] shadow-[0_16px_48px_rgba(0,0,0,.18)]">
        <div className="flex items-center gap-2.5 border-b border-[#e6e8eb] px-2.5 py-3 text-[#5f6672]">
          <span className="flex size-[34px] shrink-0 items-center justify-center"><Icon><path d="M15 6l-6 6 6 6" /></Icon></span>
          <img src={logoUrl || DEFAULT_MARK} alt="" className="size-9 shrink-0 rounded-[10px] border border-[#e6e8eb] bg-[#f1f2f4] object-contain p-1.5" />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-base font-semibold text-[#111318]">{business}</span>
            <span className="block truncate text-[13px]">The team can also help</span>
          </span>
          <span className="flex shrink-0">
            <span className="flex size-[34px] items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
            </span>
            <span className="flex size-[34px] items-center justify-center"><Icon><path d="M6 6l12 12M18 6L6 18" /></Icon></span>
          </span>
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-hidden px-[18px] pt-[22px]">
          <p className={`${bubble} bg-[#f1f2f4]`}>Hi! How can I help you with {business}?</p>
          <p className={`${bubble} ml-auto`} style={paint}>What do you offer?</p>
          <p className={`${bubble} bg-[#f1f2f4]`}>Happy to explain. What are you looking for?</p>
        </div>

        <div className="flex flex-wrap justify-end gap-1.5 px-[18px] pb-0.5 pt-1.5">
          {["Pricing", "Talk to the team"].map((label) => (
            <span key={label} className="rounded-full border-[1.5px] px-3.5 py-[7px] text-sm font-medium" style={{ borderColor: chip, color: chip, backgroundColor: `color-mix(in srgb, ${accent} 9%, #fff)` }}>{label}</span>
          ))}
        </div>
        <div className="mx-3.5 mb-2.5 mt-2 flex items-center gap-2 rounded-[22px] border border-[#e6e8eb] py-[5px] pl-4 pr-[5px]">
          <span className="flex-1 text-[15px] text-[#5f6672]">Ask a question…</span>
          {/* Grey until something is typed, then it takes the chat colour. */}
          <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#e9ebee] text-[#5f6672]">
            <Icon size={16} width={2.2}><path d="M12 19V5M5 12l7-7 7 7" /></Icon>
          </span>
        </div>
        <p className="px-4 pb-3 text-center text-xs text-[#5f6672]">AI agent · the team can follow up with you</p>
      </div>
      <div className="mx-auto flex max-w-[368px] justify-end">
        {/* The panel is open, so the launcher shows its close icon, as on a live site. */}
        <span className="flex size-[58px] items-center justify-center rounded-2xl bg-[#0b0b0c] text-white shadow-[0_6px_18px_rgba(0,0,0,.28)]">
          <Icon size={24}><path d="M6 6l12 12M18 6L6 18" /></Icon>
        </span>
      </div>
    </div>
  )
}
