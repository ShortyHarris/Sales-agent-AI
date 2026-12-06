import { Bot, Inbox, LayoutDashboard, Settings } from "lucide-react"
import { NavLink } from "react-router-dom"
import { AccountSwitcher } from "@/features/auth/AccountSwitcher"
import { UserMenu } from "@/features/auth/UserMenu"
import { cn } from "@/lib/utils"
import { BrandMark } from "./BrandMark"

const links = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/agent", label: "Agent", icon: Bot },
  { to: "/settings", label: "Settings", icon: Settings },
]

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <div className="flex h-8 items-center px-2">
        <BrandMark />
      </div>
      <AccountSwitcher onNavigate={onNavigate} />
      <nav aria-label="Main" className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            draggable={false}
            className={({ isActive }) =>
              cn(
                "group flex h-9 select-none items-center gap-2.5 rounded-lg px-2.5 font-medium transition-[transform,background-color,color] duration-150 ease-out -outline-offset-2 motion-safe:active:scale-[0.98]",
                isActive ? "bg-surface text-ink" : "text-muted hover:bg-surface/60 hover:text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn("size-4 transition-colors duration-150", isActive && "text-[var(--accent-mark)]")} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t pt-3">
        <UserMenu />
      </div>
    </div>
  )
}
