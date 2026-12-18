import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Page } from "@/components/Page"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChannelsSection } from "./ChannelsSection"
// import { InstallSection } from "./InstallSection"
import { TeamSection } from "./TeamSection"
import { UsageSection } from "./UsageSection"
// import { WidgetSection } from "./WidgetSection"

const sections = [
  // Hidden for the closer redesign: widget look and install code belong to the website chat.
  // { id: "widget", label: "Widget", Content: WidgetSection },
  // { id: "install", label: "Install", Content: InstallSection },
  { id: "channels", label: "Channels", Content: ChannelsSection },
  { id: "team", label: "Team", Content: TeamSection },
  { id: "usage", label: "Usage", Content: UsageSection },
]

export function SettingsPage() {
  const { section } = useParams()
  const navigate = useNavigate()
  const current = sections.find((s) => s.id === section)
  if (!current) return <Navigate to="/settings/channels" replace />
  return (
    <Page title={current.label}>
      <Tabs value={section} onValueChange={(next) => navigate(`/settings/${next}`)}>
        <TabsList className="mb-4 lg:hidden">
          {sections.map((s) => (
            <TabsTrigger key={s.id} value={s.id}>
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {sections.map(({ id, Content }) => (
          <TabsContent key={id} value={id} className="pt-0">
            <Content />
          </TabsContent>
        ))}
      </Tabs>
    </Page>
  )
}
