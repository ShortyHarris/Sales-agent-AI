import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Avatar } from "@/components/Avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { railLabel } from "@/lib/rail"
import { useAccount } from "./AccountProvider"

export function AccountSwitcher({ onNavigate, compact }: { onNavigate?: () => void; compact?: boolean }) {
  const { account, memberships, switchAccount } = useAccount()
  const navigate = useNavigate()

  function select(id: string) {
    if (id === account.id) return
    onNavigate?.()
    // Leave detail pages first: their ids belong to the previous account.
    navigate("/overview")
    switchAccount(id)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Business: ${account.name}. Switch business`}
        className="group flex w-full items-center rounded-xl border p-1.5 text-left transition-[transform,background-color] duration-150 ease-out hover:bg-surface data-[state=open]:bg-surface motion-safe:active:scale-[0.98]"
      >
        <Avatar name={account.name} imageUrl={account.widget_logo_url} className="shrink-0 bg-accent text-accent-fg" />
        <span className={`${railLabel(compact, "ml-2")} flex-1 truncate font-medium`}>{account.name}</span>
        <ChevronsUpDown className={`${railLabel(compact, "mx-1")} size-4 shrink-0 text-muted`} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className={compact ? "min-w-56" : "w-[var(--radix-dropdown-menu-trigger-width)]"}>
        <DropdownMenuLabel>Businesses</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={account.id} onValueChange={select}>
          {memberships.map(({ account: option }) => (
            <DropdownMenuRadioItem key={option.id} value={option.id}>
              <Avatar name={option.name} imageUrl={option.widget_logo_url} className="size-6" />
              <span className="min-w-0 flex-1 truncate">{option.name}</span>
              <DropdownMenuItemIndicator>
                <Check />
              </DropdownMenuItemIndicator>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            onNavigate?.()
            navigate("/onboarding?new=1")
          }}
        >
          <Plus />
          Add a business
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
