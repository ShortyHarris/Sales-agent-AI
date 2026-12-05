import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  side?: "center" | "left" | "right"
}

const positions = {
  center: "left-1/2 top-1/2 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-5",
  left: "inset-y-0 left-0 w-[240px] border-r",
  right: "inset-y-0 right-0 w-[320px] max-w-full border-l pt-8",
}

/** Modal dialog, and the side sheet variant. */
export function Dialog({ open, onOpenChange, title, description, children, side = "center" }: Props) {
  const sheet = side !== "center"
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <DialogPrimitive.Content
          className={cn("fixed z-50 overflow-y-auto bg-white focus:outline-none", positions[side])}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <DialogPrimitive.Title className={sheet ? "sr-only" : "pr-8 text-base font-semibold"}>{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="mt-1 text-muted">{description}</DialogPrimitive.Description>}
          <div className={sheet ? "h-full" : "mt-4"}>{children}</div>
          <DialogPrimitive.Close className="absolute right-2 top-2 rounded-md p-1 text-muted hover:bg-surface" aria-label="Close">
            <X className="size-4" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
