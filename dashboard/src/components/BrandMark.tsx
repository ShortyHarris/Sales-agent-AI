import { brand } from "@/config/brand"

export function BrandMark() {
  return (
    <span className="flex items-center gap-2 font-display font-semibold">
      <img src={brand.logo} alt="" className="size-7" />
      {brand.name}
    </span>
  )
}
