import { cva, type VariantProps } from "class-variance-authority"
import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

const badgeVariants = cva("inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4", {
  variants: {
    variant: {
      default: "border-transparent bg-surface text-ink",
      solid: "border-ink bg-ink text-canvas",
      outline: "bg-panel text-muted",
      danger: "bg-panel text-danger",
    },
  },
  defaultVariants: { variant: "default" },
})

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
