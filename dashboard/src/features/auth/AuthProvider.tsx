import type { Session } from "@supabase/supabase-js"
import { useQueryClient } from "@tanstack/react-query"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { FullScreenLoader } from "@/components/states"
import { supabase } from "@/lib/supabase"

const AuthContext = createContext<Session | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const client = useQueryClient()

  useEffect(() => {
    // Fires INITIAL_SESSION on subscribe, so no separate getSession call is needed.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "SIGNED_OUT") client.clear()
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  if (session === undefined) return <FullScreenLoader />
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
}

export const useSession = () => useContext(AuthContext)

export function useUser() {
  const session = useSession()
  if (!session) throw new Error("useUser needs a signed-in user")
  return session.user
}
