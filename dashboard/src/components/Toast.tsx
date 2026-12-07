import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

type Tone = "info" | "success" | "error"
type Action = { label: string; onClick: () => void }
type Item = { id: number; text: string; tone: Tone; action?: Action; leaving?: boolean }
type Push = (text: string, tone?: Tone, action?: Action) => void

const ToastContext = createContext<Push>(() => undefined)
export const useToast = () => useContext(ToastContext)

let next = 1

/** Small status toasts, announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const dismiss = useCallback((id: number) => {
    setItems((all) => all.map((i) => (i.id === id ? { ...i, leaving: true } : i)))
    setTimeout(() => setItems((all) => all.filter((i) => i.id !== id)), 150)
  }, [])
  const push = useCallback<Push>((text, tone = "info", action) => {
    const id = next++
    setItems((all) => [...all.slice(-3), { id, text, tone, action }])
    // A toast with a button stays longer, so there is time to use it.
    setTimeout(() => dismiss(id), action ? 12000 : 5000)
  }, [dismiss])
  const value = useMemo(() => push, [push])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {items.map((i) => (
          <div
            key={i.id}
            className={cn(
              "pointer-events-auto rounded-xl border bg-panel px-4 py-3 text-[13px] shadow-sm ease-out motion-reduce:animate-none",
              i.leaving ? "duration-150 animate-out fade-out-0 slide-out-to-bottom-2 fill-mode-forwards" : "duration-200 animate-in fade-in-0 slide-in-from-bottom-2",
              i.tone === "success" && "border-emerald-600/40",
              i.tone === "error" && "border-danger/50",
            )}
          >
            {i.action ? (
              <div className="flex items-center gap-3">
                <span className="min-w-0 flex-1">{i.text}</span>
                <button
                  type="button"
                  className="min-h-8 shrink-0 rounded-md bg-ink px-3 text-[13px] font-medium text-canvas transition-[transform,opacity] duration-150 ease-out hover:opacity-90 motion-safe:active:scale-[0.97]"
                  onClick={() => { i.action?.onClick(); dismiss(i.id) }}
                >
                  {i.action.label}
                </button>
              </div>
            ) : (
              i.text
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
