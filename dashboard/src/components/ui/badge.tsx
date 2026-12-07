import { cva, type VariantProps } from "class-variance-authority"
import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

const badgeVariants = cva("inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs font-medium leading-4", {
  variants: {
    variant: {
      default: "border-transparent bg-surface text-ink",
      solid: "border-ink bg-ink text-canvas",
      outline: "bg-panel text-muted",
      // Status colours. Each means the same thing everywhere.
      success: "border-emerald-200 bg-emerald-50 text-emerald-800", // on, done, passed
      warning: "border-amber-200 bg-amber-50 text-amber-800", // waiting on you
      danger: "border-rose-200 bg-rose-50 text-rose-700", // failed
      info: "border-sky-200 bg-sky-50 text-sky-800", // in progress, or worth knowing
    },
  },
  defaultVariants: { variant: "default" },
})

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
