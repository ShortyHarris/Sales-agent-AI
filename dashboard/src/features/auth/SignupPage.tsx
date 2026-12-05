import { useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { Note } from "@/components/FormBits"
import { supabase } from "@/lib/supabase"
import { useSession } from "./AuthProvider"
import { AuthLayout } from "./AuthLayout"
import { CredentialsForm } from "./CredentialsForm"

export function SignupPage() {
  const session = useSession()
  const [sentTo, setSentTo] = useState<string | null>(null)
  // A user who already has an account is bounced on from onboarding to the dashboard.
  if (session) return <Navigate to="/onboarding" replace />

  return (
    <AuthLayout title="Create your login">
      {sentTo ? (
        <Note>Check {sentTo} for a confirmation link, then log in.</Note>
      ) : (
        <CredentialsForm
          submitLabel="Sign up"
          passwordAutoComplete="new-password"
          onSubmit={async (email, password) => {
            const { data, error } = await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: `${window.location.origin}/onboarding` },
            })
            if (error) throw error
            if (!data.session) setSentTo(email)
          }}
        />
      )}
      <p className="mt-4 text-center text-muted">
        Have an account?{" "}
        <Link to="/login" className="font-medium text-ink underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
