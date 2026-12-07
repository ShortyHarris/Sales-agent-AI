import { ChevronsUpDown, LogOut } from "lucide-react"
import { Avatar } from "@/components/Avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { supabase } from "@/lib/supabase"
import { railLabel } from "@/lib/rail"
import { useUser } from "./AuthProvider"

export function UserMenu({ compact }: { compact?: boolean }) {
  const email = useUser().email ?? "Signed in"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="flex w-full items-center rounded-xl px-2 py-1.5 text-left transition-[transform,background-color] duration-150 ease-out hover:bg-surface data-[state=open]:bg-surface motion-safe:active:scale-[0.98]"
      >
        <Avatar name={email} className="shrink-0 rounded-full border bg-panel" />
        <span className={`${railLabel(compact, "ml-2")} flex-1 truncate text-[13px] text-muted`}>{email}</span>
        <ChevronsUpDown className={`${railLabel(compact, "mx-1")} size-4 shrink-0 text-muted`} />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className={compact ? "min-w-56" : "w-[var(--radix-dropdown-menu-trigger-width)]"}>
        <DropdownMenuLabel className="break-all">{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void supabase.auth.signOut()}>
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
