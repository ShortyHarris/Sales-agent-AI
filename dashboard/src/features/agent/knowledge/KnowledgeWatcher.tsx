import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { useToast } from "@/components/Toast"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { flash } from "./flash"
import type { Doc } from "./model"

/** One realtime channel per account: keeps the cache fresh and announces what the agent learned. */
export function KnowledgeWatcher() {
  const { account } = useAccount()
  const client = useQueryClient()
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  useEffect(() => {
    const filter = `account_id=eq.${account.id}`
    const refresh = (k: string) => void client.invalidateQueries({ queryKey: accountKey(account.id, k) })
    const channel = supabase
      .channel(`knowledge-${account.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "documents", filter }, (payload) => {
        refresh("documents")
        const next = payload.new as Partial<Doc>
        const prev = payload.old as Partial<Doc>
        if (payload.eventType === "UPDATE" && next.id && next.status !== prev.status) {
          flash(next.id)
          // Child pages are announced through their parent's counter, not one toast each.
          if (next.parent_id) return
          if (next.status === "indexed") toastRef.current(`Your agent learned ${next.chunk_count ?? 0} facts from ${next.title}`, "success")
          if (next.status === "failed") toastRef.current(`${next.title} needs attention`, "error")
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_gaps", filter }, () => refresh("gaps"))
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_activity", filter }, () => refresh("kb-activity"))
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_exam_questions", filter }, () => refresh("kb-exam"))
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [account.id, client])

  return null
}
