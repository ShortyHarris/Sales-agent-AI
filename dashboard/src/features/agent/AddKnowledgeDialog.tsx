import { Dialog } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { QaForm, TextForm, UrlForm } from "./knowledgeForms"

export function AddKnowledgeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog title="Add knowledge" open={open} onOpenChange={(o) => !o && onClose()}>
      <Tabs defaultValue="url">
        <TabsList>
          <TabsTrigger value="url">URL</TabsTrigger>
          <TabsTrigger value="text">Text</TabsTrigger>
          <TabsTrigger value="qa">Q&A</TabsTrigger>
        </TabsList>
        <TabsContent value="url">
          <UrlForm onAdded={onClose} />
        </TabsContent>
        <TabsContent value="text">
          <TextForm onAdded={onClose} />
        </TabsContent>
        <TabsContent value="qa">
          <QaForm onAdded={onClose} />
        </TabsContent>
      </Tabs>
    </Dialog>
  )
}
