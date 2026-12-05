import { Badge } from "@/components/ui/badge"
import type { Score } from "@/lib/lead"

const styles = {
  hot: { variant: "solid", label: "Hot" },
  warm: { variant: "default", label: "Warm" },
  cold: { variant: "outline", label: "Cold" },
} as const

export function ScoreChip({ score }: { score: Score | undefined }) {
  if (!score) return null
  return <Badge variant={styles[score].variant}>{styles[score].label}</Badge>
}
