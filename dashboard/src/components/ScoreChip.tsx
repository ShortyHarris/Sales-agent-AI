import { Badge } from "@/components/ui/badge"
import type { Score } from "@/lib/lead"
import { cn } from "@/lib/utils"

// Tinted fills: readable on the dark surfaces without shouting.
const styles = {
  hot: { label: "Hot", chip: "border-rose-400/25 bg-rose-500/15 text-rose-300" },
  warm: { label: "Warm", chip: "border-amber-400/25 bg-amber-500/15 text-amber-300" },
  cold: { label: "Cold", chip: "border-sky-400/25 bg-sky-500/15 text-sky-300" },
} as const

export function ScoreChip({ score }: { score: Score | undefined }) {
  if (!score) return null
  const { label, chip } = styles[score]
  return <Badge className={cn("rounded-full px-2", chip)}>{label}</Badge>
}
