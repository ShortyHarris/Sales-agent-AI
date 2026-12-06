import { useState, type FormEvent, type ReactNode } from "react"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { useAddDocument, type NewDocument } from "./useDocuments"

type Props = {
  /** Returns the document to add, or a validation message. */
  build: () => NewDocument | string
  onAdded: () => void | Promise<void>
  children: ReactNode
}

export function KnowledgeForm({ build, onAdded, children }: Props) {
  const add = useAddDocument()
  const [error, setError] = useState<unknown>(null)
  const [added, setAdded] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const result = build()
    if (typeof result === "string") return setError(result)
    setError(null)
    setBusy(true)
    try {
      // If only the follow-up step failed last time, do not insert the document twice.
      if (!added) {
        await add.mutateAsync(result)
        setAdded(true)
      }
      await onAdded()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-3">
      {children}
      <FormError error={error} />
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? "Adding" : "Add"}
        </Button>
      </div>
    </form>
  )
}
