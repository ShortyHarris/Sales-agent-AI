import { createContext, useContext, useState, type ReactNode } from "react"
import { Navigate } from "react-router-dom"
import { ErrorState, FullScreenLoader } from "@/components/states"
import { readCurrentAccountId, storeCurrentAccountId } from "./currentAccount"
import { useMemberships, type Account, type Membership } from "./useMemberships"

type AccountContextValue = {
  account: Account
  memberships: Membership[]
  switchAccount: (id: string) => void
}

const AccountContext = createContext<AccountContextValue | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const query = useMemberships()
  const [selectedId, setSelectedId] = useState(readCurrentAccountId)
  const memberships = query.data
  const current = memberships?.find((m) => m.account.id === selectedId) ?? memberships?.[0]

  if (!memberships) {
    return query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <FullScreenLoader />
  }
  if (!current) return <Navigate to="/onboarding" replace />

  function switchAccount(id: string) {
    storeCurrentAccountId(id)
    setSelectedId(id)
  }

  return (
    <AccountContext.Provider value={{ account: current.account, memberships, switchAccount }}>{children}</AccountContext.Provider>
  )
}

export function useAccount() {
  const value = useContext(AccountContext)
  if (!value) throw new Error("useAccount must be used inside AccountProvider")
  return value
}
