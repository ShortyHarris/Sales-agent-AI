import { ChevronRight } from "@/components/icons"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Disclosure({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={cn("text-xs", className)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1 rounded py-1 text-muted hover:text-ink">
        <ChevronRight className={cn("size-3.5 transition-transform duration-150 ease-out", open && "rotate-90")} />
        {label}
      </button>
      {open && <div className="mt-1 duration-150 animate-in fade-in-0">{children}</div>}
    </div>
  )
}
