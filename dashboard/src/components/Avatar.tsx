import { cn } from "@/lib/utils"

/** A logo when there is one, otherwise the first letter. */
export function Avatar({ name, imageUrl, className }: { name: string; imageUrl?: string | null; className?: string }) {
  const shape = "size-7 shrink-0 rounded-lg"
  if (imageUrl) return <img src={imageUrl} alt="" className={cn(shape, "border bg-white object-cover", className, "p-0")} />
  return (
    <span aria-hidden className={cn(shape, "flex items-center justify-center bg-surface text-xs font-semibold text-ink", className)}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  )
}
