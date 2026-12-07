import { useState } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { useSession } from "./AuthProvider"
import { AuthLayout } from "./AuthLayout"
import { AuthSwitch } from "./AuthParts"
import { CredentialsForm } from "./CredentialsForm"
import { returnPath } from "./guards"
import { VerifyCodeStep } from "./VerifyCodeStep"

export function LoginPage() {
  const session = useSession()
  const location = useLocation()
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  if (session) return <Navigate to={returnPath(location.state)} replace />
  if (pendingEmail) return <VerifyCodeStep email={pendingEmail} onBack={() => setPendingEmail(null)} />

  return (
    <AuthLayout title="Log in" subtitle="Welcome back. Your leads are waiting." closeTo="/">
      <CredentialsForm
        submitLabel="Log in"
        passwordAutoComplete="current-password"
        onSubmit={async (email, password) => {
          const { error } = await supabase.auth.signInWithPassword({ email, password })
          if (error?.code === "email_not_confirmed") {
            // They signed up but never entered the code: send a fresh one. 429 means one was just sent.
            const resent = await supabase.auth.resend({ type: "signup", email })
            if (resent.error && resent.error.status !== 429) throw resent.error
            setPendingEmail(email)
            return
          }
          if (error) throw error
        }}
      />
      <AuthSwitch question="New here?" to="/signup" label="Create an account" />
    </AuthLayout>
  )
}
