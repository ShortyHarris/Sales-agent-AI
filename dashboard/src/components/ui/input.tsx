import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

const field =
  "w-full rounded-lg border bg-panel px-3 text-base text-ink transition-[border-color,box-shadow] duration-150 hover:border-ink/25 focus-visible:border-brand sm:text-sm placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 disabled:bg-surface disabled:text-muted"

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(field, "h-9 file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-ink", props.type === "file" && "h-auto cursor-pointer py-1.5 text-muted file:cursor-pointer file:py-1.5 sm:text-[13px]", className)}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, "min-h-24 resize-none py-2", className)} {...props} />
}

