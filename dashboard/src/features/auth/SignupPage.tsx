import { useState } from "react"
import { Navigate } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { useSession } from "./AuthProvider"
import { AuthLayout } from "./AuthLayout"
import { AuthSwitch } from "./AuthParts"
import { CredentialsForm } from "./CredentialsForm"
import { VerifyCodeStep } from "./VerifyCodeStep"

export function SignupPage() {
  const session = useSession()
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  // A user who already has an account is bounced on from onboarding to the dashboard.
  if (session) return <Navigate to="/onboarding" replace />
  if (pendingEmail) return <VerifyCodeStep email={pendingEmail} onBack={() => setPendingEmail(null)} />

  return (
    <AuthLayout title="Create your account" subtitle="Set up your sales agent in a few steps." closeTo="/">
      <CredentialsForm
        submitLabel="Create account"
        passwordAutoComplete="new-password"
        onSubmit={async (email, password) => {
          const { data, error } = await supabase.auth.signUp({ email, password })
          if (error) throw error
          if (!data.session) setPendingEmail(email)
        }}
      />
      <AuthSwitch question="Already have an account?" to="/login" label="Log in" />
    </AuthLayout>
  )
}
