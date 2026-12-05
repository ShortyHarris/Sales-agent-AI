import { useNavigate } from "react-router-dom"
import { Select } from "@/components/ui/input"
import { useAccount } from "./AccountProvider"

const ADD = "__add"

export function AccountSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const { account, memberships, switchAccount } = useAccount()
  const navigate = useNavigate()
  return (
    <Select
      aria-label="Business"
      value={account.id}
      onChange={(e) => {
        onNavigate?.()
        if (e.target.value === ADD) return navigate("/onboarding?new=1")
        // Leave detail pages first: their ids belong to the previous account.
        navigate("/overview")
        switchAccount(e.target.value)
      }}
    >
      {memberships.map((m) => (
        <option key={m.account.id} value={m.account.id}>
          {m.account.name}
        </option>
      ))}
      <option value={ADD}>Add a business</option>
    </Select>
  )
}
