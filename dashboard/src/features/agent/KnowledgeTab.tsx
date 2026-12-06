import { Plus } from "lucide-react"
import { useState } from "react"
import { Note } from "@/components/FormBits"
import { FormRow } from "@/components/FormLayout"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { AddKnowledgeDialog } from "./AddKnowledgeDialog"
import { DocumentRow } from "./DocumentRow"
import { useDocuments } from "./useDocuments"

export function KnowledgeTab() {
  const query = useDocuments()
  const [adding, setAdding] = useState(false)
  const add = (
    <Button size="sm" onClick={() => setAdding(true)}>
      <Plus />
      Add
    </Button>
  )
  return (
    <div className="max-w-[960px]">
      <FormRow title="Knowledge" hint="Pages, text and answers the agent can draw on." action={add}>
        <Note>Automatic indexing is not connected yet. New items stay pending.</Note>
        <Card>
          <QueryView
            query={query}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState title="No knowledge yet" hint="Add a page link, some text or a question and answer." />}
          >
            {(documents) => (
              <ul className="divide-y">
                {documents.map((d) => (
                  <DocumentRow key={d.id} document={d} />
                ))}
              </ul>
            )}
          </QueryView>
        </Card>
      </FormRow>
      <AddKnowledgeDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}
