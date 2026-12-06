import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

type Tone = "info" | "success" | "error"
type Item = { id: number; text: string; tone: Tone }
type Push = (text: string, tone?: Tone) => void

const ToastContext = createContext<Push>(() => undefined)
export const useToast = () => useContext(ToastContext)

let next = 1

/** Small status toasts, announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const push = useCallback<Push>((text, tone = "info") => {
    const id = next++
    setItems((all) => [...all.slice(-3), { id, text, tone }])
    setTimeout(() => setItems((all) => all.filter((i) => i.id !== id)), 5000)
  }, [])
  const value = useMemo(() => push, [push])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {items.map((i) => (
          <div
            key={i.id}
            className={cn(
              "pointer-events-auto rounded-xl border bg-panel px-4 py-3 text-[13px] shadow-sm duration-200 ease-out animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none",
              i.tone === "success" && "border-emerald-400/40",
              i.tone === "error" && "border-danger/50",
            )}
          >
            {i.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
