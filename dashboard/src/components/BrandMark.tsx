import { brand } from "@/config/brand"

export function BrandMark() {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <span className={brand.markClassName} aria-hidden />
      {brand.name}
    </span>
  )
}
