import { useQueryClient } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { CopySnippet } from "@/components/CopySnippet"
import { Field, FormError, Note } from "@/components/FormBits"
import { ErrorState, FullScreenLoader } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isHttpUrl } from "@/lib/format"
import { widgetSnippet } from "@/lib/widget"
import { AuthLayout } from "./AuthLayout"
import { useUser } from "./AuthProvider"
import { storeCurrentAccountId } from "./currentAccount"
import { createAccount, type CreatedAccount } from "./createAccount"
import { membershipsKey, useMemberships } from "./useMemberships"

export function OnboardingPage() {
  const user = useUser()
  const client = useQueryClient()
  const navigate = useNavigate()
  const memberships = useMemberships()
  const [params] = useSearchParams()
  const [name, setName] = useState("")
  const [website, setWebsite] = useState("")
  const [created, setCreated] = useState<CreatedAccount | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const url = /^https?:\/\//i.test(website.trim()) ? website.trim() : `https://${website.trim()}`
    if (!isHttpUrl(url) || !new URL(url).hostname.includes(".")) return setError("Enter a valid website address.")
    setBusy(true)
    setError(null)
    try {
      const result = await createAccount(name.trim(), url)
      storeCurrentAccountId(result.id)
      setCreated(result)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function finish() {
    await client.refetchQueries({ queryKey: membershipsKey(user.id) })
    navigate("/overview")
  }

  if (created) {
    return (
      <AuthLayout title="Install the widget">
        <div className="space-y-3">
          <p className="text-muted">Paste this before the closing body tag on every page of your website.</p>
          <CopySnippet code={widgetSnippet(created.widgetKey)} />
          {!created.websiteSaved && <Note>Your account was created, but the website address was not saved.</Note>}
          <Button className="w-full" onClick={() => void finish()}>
            Go to dashboard
          </Button>
        </div>
      </AuthLayout>
    )
  }

  if (!memberships.data) {
    return memberships.error ? <ErrorState error={memberships.error} onRetry={() => void memberships.refetch()} /> : <FullScreenLoader />
  }
  // "?new=1" is the account switcher's "Add business" entry.
  if (memberships.data.length > 0 && !params.has("new")) return <Navigate to="/overview" replace />

  return (
    <AuthLayout title="Tell us about your business">
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        <Field label="Business name">
          {(id) => <Input id={id} required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Website">
          {(id) => <Input id={id} required placeholder="example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />}
        </Field>
        <FormError error={error} />
        <Button type="submit" className="w-full" disabled={busy || !name.trim()}>
          {busy ? "Creating" : "Continue"}
        </Button>
      </form>
    </AuthLayout>
  )
}
