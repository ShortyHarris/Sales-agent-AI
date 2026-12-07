import { Badge } from "@/components/ui/badge"
import type { Score } from "@/lib/lead"
import { cn } from "@/lib/utils"

// Tinted fills: readable on the dark surfaces without shouting.
const styles = {
  hot: { label: "Hot", chip: "border-rose-200 bg-rose-50 text-rose-700" },
  warm: { label: "Warm", chip: "border-amber-200 bg-amber-50 text-amber-800" },
  cold: { label: "Cold", chip: "border-sky-200 bg-sky-50 text-sky-800" },
} as const

export function ScoreChip({ score }: { score: Score | undefined }) {
  if (!score) return null
  const { label, chip } = styles[score]
  return <Badge className={cn("rounded-full px-2", chip)}>{label}</Badge>
}
