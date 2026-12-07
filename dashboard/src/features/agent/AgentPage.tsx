import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Page } from "@/components/Page"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BehaviourTab } from "./BehaviourTab"
import { KnowledgeTab } from "./knowledge/KnowledgeTab"
import { LeadsTab } from "./leads/LeadsTab"
import { ProductsTab } from "./ProductsTab"
import { TestTab } from "./TestTab"
import { useKbGaps } from "./useKbGaps"

const tabs = [
  { id: "products", label: "Products", Content: ProductsTab },
  { id: "knowledge", label: "Knowledge", Content: KnowledgeTab },
  { id: "leads", label: "Leads", Content: LeadsTab },
  { id: "behaviour", label: "Behaviour", Content: BehaviourTab },
  { id: "test", label: "Test", Content: TestTab },
]

export function AgentPage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  const gapCount = useKbGaps().data?.length ?? 0
  if (tab === "gaps") return <Navigate to="/agent/knowledge?view=suggestions" replace />
  if (!tabs.some((t) => t.id === tab)) return <Navigate to="/agent/products" replace />
  return (
    <Page title="Agent" subtitle="What your agent sells, knows and does.">
      <Tabs value={tab} onValueChange={(next) => navigate(`/agent/${next}`)}>
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
              {t.id === "knowledge" && gapCount > 0 && (
                <span className="ml-1.5 rounded-md bg-surface px-1.5 py-0.5 text-[11px] tabular-nums text-ink">{gapCount}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ id, Content }) => (
          <TabsContent key={id} value={id}>
            <Content />
          </TabsContent>
        ))}
      </Tabs>
    </Page>
  )
}
