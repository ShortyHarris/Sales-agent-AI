import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "@/components/icons"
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
  /** A click outside does not close it, so a half-filled form is not lost by accident. */
  keepOpen?: boolean
}

/**
 * The action row of a centred dialog. It stays pinned to the bottom while the body scrolls.
 * Put it last inside the dialog's content.
 */
export const dialogFooter = "sticky -bottom-5 z-10 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-panel px-5 py-3"

const positions = {
  // A bottom sheet on phones, a centred card from sm up. Only the body scrolls, never the header.
  // Centered with auto margins, so the scale animation does not fight a translate.
  center:
    "inset-x-0 bottom-0 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl border duration-200 ease-out sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[min(85dvh,780px)] sm:w-[calc(100%-2rem)] sm:max-w-[568px] sm:rounded-2xl data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=closed]:duration-150 motion-safe:max-sm:data-[state=open]:slide-in-from-bottom motion-safe:max-sm:data-[state=closed]:slide-out-to-bottom motion-safe:sm:data-[state=open]:zoom-in-95 motion-safe:sm:data-[state=closed]:zoom-out-95",
  left: "overflow-y-auto inset-y-0 left-0 w-[240px] border-r ease-drawer data-[state=open]:duration-300 data-[state=open]:slide-in-from-left data-[state=closed]:duration-200 data-[state=closed]:slide-out-to-left motion-reduce:data-[state=open]:fade-in-0 motion-reduce:data-[state=closed]:fade-out-0",
  right:
    "overflow-y-auto inset-y-0 right-0 w-[320px] max-w-full border-l pt-8 ease-drawer data-[state=open]:duration-300 data-[state=open]:slide-in-from-right data-[state=closed]:duration-200 data-[state=closed]:slide-out-to-right motion-reduce:data-[state=open]:fade-in-0 motion-reduce:data-[state=closed]:fade-out-0",
}

/** Modal dialog, and the side sheet variant. */
export function Dialog({ open, onOpenChange, title, description, children, side = "center", className, keepOpen }: Props) {
  const sheet = side !== "center"
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-night/40 duration-200 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150" />
        <DialogPrimitive.Content
          onInteractOutside={keepOpen ? (e) => e.preventDefault() : undefined}
          className={cn(
            "fixed z-50 overscroll-contain bg-panel shadow-xl focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out",
            positions[side],
            className,
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          {sheet ? (
            <>
              <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
              {description && <DialogPrimitive.Description className="mt-1 text-muted">{description}</DialogPrimitive.Description>}
              <div className="h-full">{children}</div>
            </>
          ) : (
            <>
              <header className="flex min-h-14 shrink-0 items-center justify-center border-b px-14 py-3 text-center">
                <DialogPrimitive.Title className="type-subtitle">{title}</DialogPrimitive.Title>
              </header>
              <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain p-5">
                {description && <DialogPrimitive.Description className="mb-4 text-muted">{description}</DialogPrimitive.Description>}
                {children}
              </div>
            </>
          )}
          <DialogPrimitive.Close className={cn("absolute rounded-full p-2 text-muted transition-[transform,background-color,color] duration-150 hover:bg-surface hover:text-ink motion-safe:active:scale-95", sheet ? "right-2 top-2" : "left-3 top-3")} aria-label="Close">
            <X className="size-4" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
