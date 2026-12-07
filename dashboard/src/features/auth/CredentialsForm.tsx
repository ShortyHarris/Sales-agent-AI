import { useState, type FormEvent } from "react"
import { AUTH_SUBMIT, AuthError, AuthField, SubmitLabel } from "./AuthParts"

type Props = {
  submitLabel: string
  passwordAutoComplete: "current-password" | "new-password"
  onSubmit: (email: string, password: string) => Promise<void>
}

export function CredentialsForm({ submitLabel, passwordAutoComplete, onSubmit }: Props) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const isNew = passwordAutoComplete === "new-password"

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSubmit(email.trim(), password)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <AuthField label="Email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <AuthField
        label="Password"
        type={show ? "text" : "password"}
        required
        minLength={isNew ? 8 : undefined}
        autoComplete={passwordAutoComplete}
        hint={isNew ? "At least 8 characters." : undefined}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        action={
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-pressed={show}
            aria-label="Show password"
            className="h-9 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent px-2 text-[13px] font-semibold text-brand transition-[background-color,transform] hover:bg-mist active:scale-[0.97] motion-reduce:active:scale-100"
          >
            {show ? "Hide" : "Show"}
          </button>
        }
      />
      <AuthError error={error} />
      <button type="submit" className={AUTH_SUBMIT} disabled={busy}>
        <SubmitLabel busy={busy} label={submitLabel} />
      </button>
    </form>
  )
}
