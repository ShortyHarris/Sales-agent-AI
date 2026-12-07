import { useEffect, type ReactNode } from "react"
import { useBlocker } from "react-router-dom"
import { FormError } from "./FormBits"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"

function LeaveGuard({ when }: { when: boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!when) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [when])
  return (
    <Dialog title="Leave without saving?" description="Your changes on this page will be lost." open={blocker.state === "blocked"} onOpenChange={(open) => !open && blocker.reset?.()}>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => blocker.reset?.()}>
          Keep editing
        </Button>
        <Button className="bg-danger text-white hover:bg-danger/90" onClick={() => blocker.proceed?.()}>
          Leave
        </Button>
      </div>
    </Dialog>
  )
}

/** One topic of a page: what it is on the left, its content on the right. */
export function FormRow({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-4 py-6 first:pt-2 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
      <div>
        <h2 className="type-title">{title}</h2>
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
      <LeaveGuard when={dirty} />
      {visible && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t bg-panel py-3 duration-200 animate-in fade-in-0">
          <div className="mr-auto">
            {error ? <FormError error={error} /> : <p className="text-[13px] text-muted">{dirty ? "Unsaved changes" : pending ? "Saving" : "Saved"}</p>}
          </div>
          {dirty && (
            <>
              <Button variant="ghost" disabled={pending} onClick={onDiscard}>
                Discard
              </Button>
              <Button type="submit" className="min-w-20" disabled={pending}>
                {pending ? "Saving" : "Save"}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
