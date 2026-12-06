import { useMemo, useState } from "react"
import { FormError } from "@/components/FormBits"
import { useToast } from "@/components/Toast"
import { Button } from "@/components/ui/button"
import { useAccount } from "@/features/auth/AccountProvider"
import { supabase } from "@/lib/supabase"
import { clearDraft, findDrafts } from "../drafts"
import { useCreateDocuments, useInvalidateKnowledge } from "./hooks"
import type { Doc } from "./model"

/** Offers to move items that only exist in this browser's local storage into the account. */
export function LocalMigration({ docs }: { docs: Doc[] }) {
  const { account } = useAccount()
  const create = useCreateDocuments()
  const refresh = useInvalidateKnowledge()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const drafts = useMemo(() => findDrafts(docs.map((d) => d.id)), [docs])
  if (drafts.length === 0) return null

  async function move() {
    setBusy(true)
    setError(null)
    try {
      for (const draft of drafts) {
        const old = docs.find((d) => d.id === draft.documentId)
        if (!old) continue
        const qa = /^Q:\s*([\s\S]*?)\nA:\s*([\s\S]*)$/.exec(draft.content)
        await create.mutateAsync([
          qa
            ? { source_type: "qa", title: qa[1].trim(), content: qa[2].trim(), product_id: old.product_id }
            : { source_type: "text", title: old.title, content: draft.content, product_id: old.product_id },
        ])
        // The old row has nothing to learn from; remove it and the browser copy.
        await supabase.from("documents").delete().eq("account_id", account.id).eq("id", old.id)
        clearDraft(draft.documentId)
      }
      refresh()
      toast("Moved to your agent. Learning…")
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-panel px-4 py-3">
      <p className="flex-1 basis-60">You have {drafts.length} item{drafts.length > 1 ? "s" : ""} saved only in this browser. Move {drafts.length > 1 ? "them" : "it"} to your agent?</p>
      <Button size="sm" disabled={busy} onClick={() => void move()}>{busy ? "Moving" : "Move to my agent"}</Button>
      <FormError error={error} />
    </div>
  )
}
