import { Link, Navigate, useLocation } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { useSession } from "./AuthProvider"
import { AuthLayout } from "./AuthLayout"
import { CredentialsForm } from "./CredentialsForm"
import { returnPath } from "./guards"

export function LoginPage() {
  const session = useSession()
  const location = useLocation()
  if (session) return <Navigate to={returnPath(location.state)} replace />

  return (
    <AuthLayout title="Log in">
      <CredentialsForm
        submitLabel="Log in"
        passwordAutoComplete="current-password"
        onSubmit={async (email, password) => {
          const { error } = await supabase.auth.signInWithPassword({ email, password })
          if (error) throw error
        }}
      />
      <p className="mt-4 text-center text-muted">
        No account?{" "}
        <Link to="/signup" className="font-medium text-ink underline">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  )
}
