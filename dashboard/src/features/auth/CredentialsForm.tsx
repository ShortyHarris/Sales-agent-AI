import { useState, type FormEvent } from "react"
import { Field, FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Props = {
  submitLabel: string
  passwordAutoComplete: "current-password" | "new-password"
  onSubmit: (email: string, password: string) => Promise<void>
}

export function CredentialsForm({ submitLabel, passwordAutoComplete, onSubmit }: Props) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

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
    <form onSubmit={(e) => void submit(e)} className="space-y-3">
      <Field label="Email">
        {(id) => <Input id={id} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Field label="Password" hint={passwordAutoComplete === "new-password" ? "At least 8 characters." : undefined}>
        {(id) => (
          <Input
            id={id}
            type="password"
            required
            minLength={passwordAutoComplete === "new-password" ? 8 : undefined}
            autoComplete={passwordAutoComplete}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <FormError error={error} />
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Please wait" : submitLabel}
      </Button>
    </form>
  )
}
