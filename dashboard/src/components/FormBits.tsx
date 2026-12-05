import { useId, type ReactNode } from "react"
import { Label } from "@/components/ui/label"
import { errorMessage } from "@/lib/format"

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function FormError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="text-[13px] text-danger">
      {typeof error === "string" ? error : errorMessage(error)}
    </p>
  )
}

export function Note({ children }: { children: ReactNode }) {
  return <div className="rounded-lg bg-surface px-3 py-2 text-[13px] text-muted">{children}</div>
}
