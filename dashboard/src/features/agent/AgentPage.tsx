import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Page } from "@/components/Page"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BehaviourTab } from "./BehaviourTab"
import { GapsTab } from "./GapsTab"
import { KnowledgeTab } from "./KnowledgeTab"
import { ProductsTab } from "./ProductsTab"
import { TestTab } from "./TestTab"

const tabs = [
  { id: "products", label: "Products", Content: ProductsTab },
  { id: "knowledge", label: "Knowledge", Content: KnowledgeTab },
  { id: "gaps", label: "Gaps", Content: GapsTab },
  { id: "behaviour", label: "Behaviour", Content: BehaviourTab },
  { id: "test", label: "Test", Content: TestTab },
]

export function AgentPage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  if (!tabs.some((t) => t.id === tab)) return <Navigate to="/agent/products" replace />
  return (
    <Page title="Agent">
      <Tabs value={tab} onValueChange={(next) => navigate(`/agent/${next}`)}>
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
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
