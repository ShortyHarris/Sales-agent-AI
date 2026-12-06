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
  className?: string
}

const positions = {
  // Centered with auto margins, so the scale animation does not fight a translate.
  center:
    "inset-0 m-auto h-fit max-h-[90vh] w-[calc(100%-2rem)] max-w-lg rounded-2xl border p-5 duration-200 ease-out data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-150",
  left: "inset-y-0 left-0 w-[240px] border-r ease-drawer data-[state=open]:duration-300 data-[state=open]:slide-in-from-left data-[state=closed]:duration-200 data-[state=closed]:slide-out-to-left motion-reduce:data-[state=open]:fade-in-0 motion-reduce:data-[state=closed]:fade-out-0",
  right:
    "inset-y-0 right-0 w-[320px] max-w-full border-l pt-8 ease-drawer data-[state=open]:duration-300 data-[state=open]:slide-in-from-right data-[state=closed]:duration-200 data-[state=closed]:slide-out-to-right motion-reduce:data-[state=open]:fade-in-0 motion-reduce:data-[state=closed]:fade-out-0",
}

/** Modal dialog, and the side sheet variant. */
export function Dialog({ open, onOpenChange, title, description, children, side = "center", className }: Props) {
  const sheet = side !== "center"
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/60 duration-200 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-50 overflow-y-auto overscroll-contain bg-panel focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out",
            positions[side],
            className,
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <DialogPrimitive.Title className={sheet ? "sr-only" : "pr-8 text-base font-semibold"}>{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="mt-1 text-muted">{description}</DialogPrimitive.Description>}
          <div className={sheet ? "h-full" : "mt-4"}>{children}</div>
          <DialogPrimitive.Close className="absolute right-2 top-2 rounded-md p-1.5 text-muted transition-[transform,background-color,color] duration-150 hover:bg-surface hover:text-ink motion-safe:active:scale-95" aria-label="Close">
            <X className="size-4" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
