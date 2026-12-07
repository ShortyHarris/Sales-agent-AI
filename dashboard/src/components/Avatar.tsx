import { cn } from "@/lib/utils"

// Dark enough at both ends for a white letter.
const GRADIENTS = [
  ["#6d28d9", "#db2777"],
  ["#0056d2", "#0e7490"],
  ["#047857", "#0369a1"],
  ["#c2410c", "#be185d"],
  ["#4338ca", "#0369a1"],
  ["#9d174d", "#7c3aed"],
]

/** Looks random, but the same name always gets the same colours. */
function gradient(name: string) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const [from, to] = GRADIENTS[hash % GRADIENTS.length]!
  return `linear-gradient(135deg, ${from}, ${to})`
}

/** A logo when there is one, otherwise the first letter on a gradient. */
export function Avatar({ name, imageUrl, className }: { name: string; imageUrl?: string | null; className?: string }) {
  const shape = "size-7 shrink-0 rounded-lg"
  if (imageUrl) return <img src={imageUrl} alt="" className={cn(shape, "border bg-white object-cover", className, "p-0")} />
  return (
    <span aria-hidden style={{ backgroundImage: gradient(name) }} className={cn(shape, "flex items-center justify-center text-xs font-semibold text-white", className)}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  )
}
