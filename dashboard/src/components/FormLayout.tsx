import type { ReactNode } from "react"
import { FormError } from "./FormBits"
import { Button } from "./ui/button"

/** One topic of a page: what it is on the left, its content on the right. */
export function FormRow({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-4 py-6 first:pt-2 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {hint && <p className="mt-1 text-[13px] text-muted">{hint}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  )
}

type SaveBarProps = { dirty: boolean; pending: boolean; saved: boolean; error: unknown; onDiscard: () => void }

/** Appears once there is something to save, and stays reachable while the form scrolls. */
export function SaveBar({ dirty, pending, saved, error, onDiscard }: SaveBarProps) {
  const visible = dirty || pending || saved || Boolean(error)
  return (
    <div role="status" className="sticky bottom-0">
      {visible && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t bg-canvas py-3 duration-200 animate-in fade-in-0">
          <div className="mr-auto">
            {error ? <FormError error={error} /> : <p className="text-[13px] text-muted">{dirty ? "Unsaved changes" : pending ? "Saving" : "Saved"}</p>}
          </div>
          {dirty && (
            <>
              <Button variant="ghost" disabled={pending} onClick={onDiscard}>
                Discard
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving" : "Save"}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
