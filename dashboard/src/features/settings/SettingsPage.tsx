import { Navigate, NavLink, useParams } from "react-router-dom"
import { Page } from "@/components/Page"
import { cn } from "@/lib/utils"
import { ChannelsSection } from "./ChannelsSection"
import { InstallSection } from "./InstallSection"
import { TeamSection } from "./TeamSection"
import { UsageSection } from "./UsageSection"
import { WidgetSection } from "./WidgetSection"

const sections = [
  { id: "widget", label: "Widget", Content: WidgetSection },
  { id: "install", label: "Install", Content: InstallSection },
  { id: "channels", label: "Channels", Content: ChannelsSection },
  { id: "team", label: "Team", Content: TeamSection },
  { id: "usage", label: "Usage", Content: UsageSection },
]

export function SettingsPage() {
  const { section } = useParams()
  const current = sections.find((s) => s.id === section)
  if (!current) return <Navigate to="/settings/widget" replace />
  return (
    <Page title="Settings">
      <div className="flex flex-col gap-4 md:flex-row">
        <nav aria-label="Settings" className="flex shrink-0 gap-1 overflow-x-auto md:w-40 md:flex-col">
          {sections.map((s) => (
            <NavLink
              key={s.id}
              to={`/settings/${s.id}`}
              className={({ isActive }) => cn("rounded-lg px-3 py-1.5 font-medium", isActive ? "bg-surface text-ink" : "text-muted hover:text-ink")}
            >
              {s.label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 flex-1">
          <current.Content />
        </div>
      </div>
    </Page>
  )
}
