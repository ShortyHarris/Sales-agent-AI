import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

const field =
  "w-full rounded-lg border bg-panel px-3 text-base text-ink transition-[border-color,box-shadow] duration-150 hover:border-ink/20 focus-visible:border-ink/30 sm:text-sm placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/15 disabled:bg-surface disabled:text-muted"

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(field, "h-9 file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-ink", className)}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, "min-h-24 resize-none py-2", className)} {...props} />
}

