import { Plus } from "lucide-react"
import { useState } from "react"
import { Note } from "@/components/FormBits"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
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
    <div className="space-y-3">
      <Note>Automatic indexing is not connected yet. New items stay pending.</Note>
      <Card>
        <CardHeader title="Knowledge" action={add} />
        <QueryView
          query={query}
          isEmpty={(d) => d.length === 0}
          empty={<EmptyState title="No knowledge yet" hint="Add a page link, some text or a question and answer." action={add} />}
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
      <AddKnowledgeDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}
