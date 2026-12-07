import { brand } from "@/config/brand"
import { railLabel } from "@/lib/rail"

export function BrandMark({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center font-display text-lg font-medium tracking-[-0.03em]" title={compact ? brand.name : undefined}>
      <img src={brand.logo} alt="" className="size-7 shrink-0" />
      <span className={railLabel(compact, "ml-2")}>{brand.name}</span>
    </span>
  )
}
