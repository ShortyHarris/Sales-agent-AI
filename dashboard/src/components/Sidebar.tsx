import { Bot, Inbox, LayoutDashboard, LogOut, Settings } from "lucide-react"
import { NavLink } from "react-router-dom"
import { AccountSwitcher } from "@/features/auth/AccountSwitcher"
import { useUser } from "@/features/auth/AuthProvider"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"
import { BrandMark } from "./BrandMark"
import { Button } from "./ui/button"

const links = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/agent", label: "Agent", icon: Bot },
  { to: "/settings", label: "Settings", icon: Settings },
]

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const user = useUser()
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <div className="px-2 pt-1">
        <BrandMark />
      </div>
      <AccountSwitcher onNavigate={onNavigate} />
      <nav aria-label="Main" className="space-y-0.5">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn("flex items-center gap-2 rounded-lg px-2 py-2 font-medium", isActive ? "bg-surface text-ink" : "text-muted hover:bg-surface hover:text-ink")
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t pt-3">
        <p className="truncate px-2 text-xs text-muted">{user.email}</p>
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => void supabase.auth.signOut()}>
          <LogOut />
          Log out
        </Button>
      </div>
    </div>
  )
}
