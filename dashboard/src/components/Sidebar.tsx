import { Bot, Inbox, LayoutDashboard, Settings } from "lucide-react"
import { NavLink } from "react-router-dom"
import { AccountSwitcher } from "@/features/auth/AccountSwitcher"
import { UserMenu } from "@/features/auth/UserMenu"
import { railLabel } from "@/lib/rail"
import { cn } from "@/lib/utils"
import { BrandMark } from "./BrandMark"

const links = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/agent", label: "Agent", icon: Bot },
  { to: "/settings", label: "Settings", icon: Settings },
]

/** `compact` renders an icon rail: labels become tooltips. */
export function Sidebar({ onNavigate, compact }: { onNavigate?: () => void; compact?: boolean }) {
  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <div className="flex h-8 items-center px-2">
        <BrandMark compact={compact} />
      </div>
      <AccountSwitcher onNavigate={onNavigate} compact={compact} />
      <nav aria-label="Main" className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            draggable={false}
            title={compact ? label : undefined}
            aria-label={compact ? label : undefined}
            className={({ isActive }) =>
              cn(
                "group flex h-9 select-none items-center rounded-lg px-3.5 font-medium transition-[transform,background-color,color] duration-150 ease-out -outline-offset-2 motion-safe:active:scale-[0.98]",
                isActive ? "bg-surface text-ink" : "text-muted hover:bg-surface/60 hover:text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn("size-4 shrink-0 transition-colors duration-150", isActive && "text-[var(--accent-mark)]")} />
                <span className={railLabel(compact)}>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t pt-3">
        <UserMenu compact={compact} />
      </div>
    </div>
  )
}
