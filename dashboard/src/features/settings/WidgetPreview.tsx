import { MessageCircle, X } from "lucide-react"
import { accentColors } from "@/lib/color"

type Props = { name: string; color: string; logoUrl: string | null }

export function WidgetPreview({ name, color, logoUrl }: Props) {
  const { accent, foreground, needsEdge } = accentColors(color)
  const paint = { backgroundColor: accent, color: foreground, boxShadow: needsEdge ? "inset 0 0 0 1px #e6e8eb" : undefined }
  return (
    <div className="space-y-4 rounded-2xl bg-surface p-4 xl:sticky xl:top-0 [&_*]:transition-colors [&_*]:duration-150" aria-label="Widget preview" role="img">
      <div className="overflow-hidden rounded-2xl border border-[#e6e8eb] bg-white text-[#111318]">
        <div className="flex items-center gap-2 p-3" style={paint}>
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-8 w-8 rounded-full bg-white object-cover" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#111318]">
              {(name.trim()[0] ?? "A").toUpperCase()}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate font-semibold">{name || "Your business"}</span>
          <X className="size-4" />
        </div>
        <div className="space-y-2 p-3">
          <p className="w-fit rounded-2xl bg-[#f1f2f4] px-3 py-2">Hi, how can I help?</p>
          <p className="ml-auto w-fit rounded-2xl px-3 py-2" style={paint}>
            What do you offer?
          </p>
        </div>
      </div>
      <div className="flex justify-end">
        <span className="flex h-14 w-14 items-center justify-center rounded-full" style={paint}>
          <MessageCircle className="size-6" />
        </span>
      </div>
    </div>
  )
}
