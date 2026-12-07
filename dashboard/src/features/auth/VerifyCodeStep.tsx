import { useEffect, useState, type FormEvent } from "react"
import { supabase } from "@/lib/supabase"
import { AuthLayout } from "./AuthLayout"
import { AUTH_SUBMIT, AuthError, AuthField, SubmitLabel } from "./AuthParts"

// Supabase's minimum gap between two emails to the same address.
const RESEND_SECONDS = 60
const LINK_BUTTON = "cursor-pointer border-0 bg-transparent p-0 text-[14px] font-semibold text-brand disabled:cursor-default disabled:text-ink-muted"

/** Confirms a new email address with the emailed code. Success starts a session, so the page around it redirects. */
export function VerifyCodeStep({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState("")
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(RESEND_SECONDS)

  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" })
    if (error) setError(error)
    setBusy(false)
  }

  async function resend() {
    setError(null)
    setWait(RESEND_SECONDS)
    const { error } = await supabase.auth.resend({ type: "signup", email })
    if (error) setError(error)
  }

  return (
    <AuthLayout title="Check your email" subtitle={`Enter the code we sent to ${email}.`} closeTo="/">
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        {/* The code length is a Supabase setting (6 to 10 digits), so don't fix it here. */}
        <AuthField
          label="Code"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6,10}"
          title="The digits from the email"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))}
        />
        <AuthError error={error} />
        <button type="submit" className={AUTH_SUBMIT} disabled={busy}>
          <SubmitLabel busy={busy} label="Confirm email" />
        </button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <button type="button" className={LINK_BUTTON} disabled={wait > 0} onClick={() => void resend()}>
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
        <button type="button" className={LINK_BUTTON} onClick={onBack}>
          Use a different email
        </button>
      </div>
    </AuthLayout>
  )
}
