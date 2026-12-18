import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Page } from "@/components/Page"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BehaviourTab } from "./BehaviourTab"
import { KnowledgeTab } from "./knowledge/KnowledgeTab"
// import { LeadsTab } from "./leads/LeadsTab"
import { ProductsTab } from "./ProductsTab"
// import { TestTab } from "./TestTab"
import { useKbGaps } from "./useKbGaps"

const tabs = [
  { id: "products", label: "Products", about: "What your agent can recommend and sell.", Content: ProductsTab },
  { id: "knowledge", label: "Knowledge", about: "What your agent knows and answers from.", Content: KnowledgeTab },
  // Hidden for the closer redesign: the closer works leads that are already hot.
  // { id: "leads", label: "Leads", about: "Who is a good lead and who hears about them.", Content: LeadsTab },
  { id: "behaviour", label: "Behaviour", about: "What your agent aims for and where it sends people.", Content: BehaviourTab },
  // Hidden for the closer redesign: this tests the website chat widget.
  // { id: "test", label: "Test", about: "Chat with your agent the way a visitor would.", Content: TestTab },
]

export function AgentPage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  const gapCount = useKbGaps().data?.length ?? 0
  if (tab === "gaps") return <Navigate to="/agent/knowledge?view=suggestions" replace />
  const current = tabs.find((t) => t.id === tab)
  if (!current) return <Navigate to="/agent/knowledge" replace />
  return (
    <Page title={current.label} subtitle={current.about}>
      <Tabs value={tab} onValueChange={(next) => navigate(`/agent/${next}`)}>
        <TabsList className="mb-4 lg:hidden">
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
              {t.id === "knowledge" && gapCount > 0 && (
                <span className="ml-1.5 rounded-md bg-surface px-1.5 py-0.5 text-xs tabular-nums text-ink">{gapCount}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ id, Content }) => (
          <TabsContent key={id} value={id} className="pt-0">
            <Content />
          </TabsContent>
        ))}
      </Tabs>
    </Page>
  )
}
