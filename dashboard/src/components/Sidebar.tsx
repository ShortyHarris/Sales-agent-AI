import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "framer-motion"
// Inbox and FlaskConical icons were used by the hidden Inbox and Test items.
import { BookOpen, ChevronDown, LayoutDashboard, Settings, type LucideIcon } from "@/components/icons"
import { useState } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import { useKbGaps } from "@/features/agent/useKbGaps"
import { AccountSwitcher } from "@/features/auth/AccountSwitcher"
import { UserMenu } from "@/features/auth/UserMenu"
import { railLabel } from "@/lib/rail"
import { cn } from "@/lib/utils"
import { BrandMark } from "./BrandMark"

type Child = { to: string; label: string }
type Item = { label: string; icon: LucideIcon; to: string; children?: Child[] }

const items: Item[] = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard },
  // Hidden for the AI closer redesign: inbound website chat is not part of the closer.
  // { to: "/inbox", label: "Inbox", icon: Inbox },
  {
    to: "/agent/knowledge",
    label: "Train",
    icon: BookOpen,
    children: [
      { to: "/agent/knowledge", label: "Knowledge" },
      { to: "/agent/products", label: "Products" },
      // Hidden for the closer redesign: the closer works leads that are already hot, so lead scoring rules are not needed.
      // { to: "/agent/leads", label: "Leads" },
      { to: "/agent/behaviour", label: "Behaviour" },
    ],
  },
  // Hidden for the closer redesign: this tests the website chat widget.
  // { to: "/agent/test", label: "Test", icon: FlaskConical },
  {
    to: "/settings/channels",
    label: "Settings",
    icon: Settings,
    children: [
      // Hidden for the closer redesign: widget look and install code belong to the website chat.
      // { to: "/settings/widget", label: "Widget" },
      // { to: "/settings/install", label: "Install" },
      { to: "/settings/channels", label: "Channels" },
      { to: "/settings/team", label: "Team" },
      { to: "/settings/usage", label: "Usage" },
    ],
  },
]

const row =
  "flex h-9 w-full select-none items-center rounded-lg px-3.5 font-medium transition-[transform,background-color,color] duration-150 ease-out -outline-offset-2 motion-safe:active:scale-[0.98]"
const idle = "text-ink-soft hover:bg-surface hover:text-ink"
const current = "bg-[#eceef2] font-semibold text-brand"

/** `compact` renders an icon rail: labels become tooltips and groups go straight to their first page. */
export function Sidebar({ onNavigate, compact }: { onNavigate?: () => void; compact?: boolean }) {
  const { pathname } = useLocation()
  const gaps = useKbGaps().data?.length ?? 0
  // A group opens by itself when you are inside it; clicking its header overrides that.
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  const reduce = useReducedMotion()
  const spring = reduce ? { duration: 0 } : { duration: 0.26, ease: [0.32, 0.72, 0, 1] as const }

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="flex h-full flex-col gap-4 p-3">
        <div className="flex h-9 items-center px-2">
          <BrandMark compact={compact} />
        </div>
        <AccountSwitcher onNavigate={onNavigate} compact={compact} />
        <nav aria-label="Main" className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
          {items.map(({ to, label, icon: Icon, children }) => {
            const inside = children?.some((c) => pathname.startsWith(c.to)) ?? false
            const icon = <Icon className={cn("size-5 shrink-0", inside && "text-brand")} />

            if (!children || compact) {
              return (
                <NavLink
                  key={label}
                  to={to}
                  onClick={onNavigate}
                  draggable={false}
                  title={compact ? label : undefined}
                  aria-label={compact ? label : undefined}
                  className={({ isActive }) => cn(row, isActive || inside ? current : idle)}
                >
                  {icon}
                  <span className={railLabel(compact)}>{label}</span>
                </NavLink>
              )
            }

            const open = toggled[label] ?? inside
            return (
              <div key={label}>
                <button type="button" aria-expanded={open} onClick={() => setToggled((t) => ({ ...t, [label]: !open }))} className={cn(row, idle, inside && !open && "bg-[#eceef2] font-semibold text-ink")}>
                  {icon}
                  <span className="ml-2.5 flex-1 text-left">{label}</span>
                  <m.span aria-hidden initial={false} animate={{ rotate: open ? 0 : -90 }} transition={spring} className="flex">
                    <ChevronDown className="size-4 text-muted" />
                  </m.span>
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                  <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { ...spring, duration: reduce ? 0 : 0.18 } }} transition={spring} className="overflow-hidden">
                      <ul className="relative my-0.5 space-y-0.5 before:absolute before:inset-y-1 before:left-[23.5px] before:w-px before:bg-line">
                        {children.map((child) => (
                          <li key={child.to}>
                            <NavLink
                              to={child.to}
                              onClick={onNavigate}
                              draggable={false}
                              className={({ isActive }) =>
                                cn(
                                  "relative flex h-9 items-center rounded-lg pl-11 pr-3 transition-[transform,background-color,color] duration-150 ease-out -outline-offset-2 motion-safe:active:scale-[0.98]",
                                  isActive
                                    ? "bg-[#eceef2] font-semibold text-ink before:absolute before:inset-y-2 before:left-[22.5px] before:w-[3px] before:rounded-full before:bg-brand"
                                    : "font-medium text-muted hover:bg-surface hover:text-ink",
                                )
                              }
                            >
                              {child.label}
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                  </m.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
          {gaps > 0 && !compact && (
            <Link to="/agent/knowledge?view=suggestions" onClick={onNavigate} className="mx-1 mt-3 block rounded-lg bg-sky px-3 py-2 text-[13px] font-medium text-brand transition-[transform,background-color] duration-150 ease-out hover:bg-[#d6e6ff] motion-safe:active:scale-[0.98]">
              {gaps} unanswered {gaps === 1 ? "question" : "questions"} to review
            </Link>
          )}
        </nav>
        <div className="border-t pt-3">
          <UserMenu compact={compact} />
        </div>
      </div>
    </LazyMotion>
  )
}
