import { useId, type InputHTMLAttributes, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { CTA_BTN } from "@/features/home/marketing"
import { errorMessage } from "@/lib/format"

// Light form pieces for the sign-in screens. The dashboard's own inputs are styled for its dark theme.

export const AUTH_SUBMIT = `${CTA_BTN} h-[52px] w-full cursor-pointer border-0 text-[16px] disabled:cursor-default disabled:opacity-60`

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; action?: ReactNode }

/** Label inside the box, so the whole box reads as one field. */
export function AuthField({ label, hint, action, ...props }: FieldProps) {
  const id = useId()
  return (
    <div>
      <div className="flex items-center rounded-xl border border-solid border-hairline bg-white pr-2 transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-1 focus-within:ring-brand">
        {/* The label wraps the input, so a click anywhere in the box starts typing. The input stays
            inside the padding: browsers paint autofill as a square, which would cover the corners. */}
        <label htmlFor={id} className="block min-w-0 flex-1 cursor-text px-4 py-2.5">
          <span className="block text-[12px] font-semibold text-ink-muted">{label}</span>
          <input
            id={id}
            aria-describedby={hint ? `${id}-hint` : undefined}
            // The inset shadow hides the browser's blue autofill fill.
            className="block w-full border-0 bg-transparent p-0 text-[16px] leading-6 text-ink-strong !outline-none placeholder:text-ink-muted/60 autofill:shadow-[inset_0_0_0_100px_#fff] autofill:[-webkit-text-fill-color:#1f1f1f]"
            {...props}
          />
        </label>
        {action}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="m-0 mt-1.5 text-[13px] text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export function AuthError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="m-0 rounded-xl bg-[#fdeceb] px-4 py-3 text-[14px] text-[#a5150f] duration-200 animate-in fade-in slide-in-from-top-1">
      {typeof error === "string" ? error : errorMessage(error)}
    </p>
  )
}

/** The submit button's label, with a spinner while the request is out. */
export function SubmitLabel({ busy, label }: { busy: boolean; label: string }) {
  if (!busy) return <>{label}</>
  return (
    <>
      <span aria-hidden className="mr-2.5 size-4 animate-spin rounded-full border-2 border-solid border-white/40 border-t-white [animation-duration:600ms]" />
      Please wait
    </>
  )
}

export function AuthNote({ children }: { children: ReactNode }) {
  return <div className="rounded-xl bg-mist px-4 py-3 text-[15px] leading-[1.5] text-ink-muted">{children}</div>
}

/** "New here?" between two rules, then a quiet button to the other screen. */
export function AuthSwitch({ question, to, label }: { question: string; to: string; label: string }) {
  return (
    <div className="mt-8">
      <div className="flex items-center gap-4 text-[14px] text-ink-muted before:h-px before:flex-1 before:bg-hairline after:h-px after:flex-1 after:bg-hairline">
        {question}
      </div>
      <Link
        to={to}
        className="mt-5 flex h-[52px] items-center justify-center rounded-full border border-solid border-hairline text-[16px] font-semibold text-ink-strong no-underline transition-[color,border-color,transform] hover:border-brand hover:text-brand active:scale-[0.97] motion-reduce:active:scale-100"
      >
        {label}
      </Link>
    </div>
  )
}
