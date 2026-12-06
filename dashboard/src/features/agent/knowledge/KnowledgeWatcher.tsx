import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useToast } from "@/components/Toast"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { flash } from "./flash"
import type { Doc } from "./model"

/** Fired when a website's pages are found. The Knowledge page opens the review when it hears it. */
export const REVIEW_READY = "kb-review-ready"
export const KNOWLEDGE_PATH = "/agent/knowledge"

/** One realtime channel per account: keeps the cache fresh and announces what the agent learned. */
export function KnowledgeWatcher() {
  const { account } = useAccount()
  const client = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const latest = useRef({ toast, navigate, pathname })
  latest.current = { toast, navigate, pathname }

  useEffect(() => {
    const filter = `account_id=eq.${account.id}`
    const refresh = (k: string) => void client.invalidateQueries({ queryKey: accountKey(account.id, k) })
    const channel = supabase
      .channel(`knowledge-${account.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "documents", filter }, (payload) => {
        const next = payload.new as Partial<Doc>
        // Realtime only sends the id of the old row, so compare with the status the page already knows.
        const known = client.getQueryData<Doc[]>(accountKey(account.id, "documents"))
        const prevStatus = known?.find((d) => d.id === next.id)?.status
        // Keep the cached row current even when no page is showing it, so the next comparison is right.
        if (known && next.id) client.setQueryData<Doc[]>(accountKey(account.id, "documents"), known.map((d) => (d.id === next.id ? { ...d, ...next } : d)))
        refresh("documents")
        if (payload.eventType !== "UPDATE" || !next.id || !known || next.status === prevStatus) return
        flash(next.id)
        // Child pages are announced through their parent's counter, not one toast each.
        if (next.parent_id) return
        const { toast: say, navigate: go, pathname: here } = latest.current
        if (next.status === "awaiting_review") {
          const found = (next.crawl_options as { discovered?: unknown[] } | null)?.discovered?.length ?? 0
          if (here.startsWith(KNOWLEDGE_PATH)) {
            window.dispatchEvent(new CustomEvent(REVIEW_READY, { detail: next.id }))
          } else {
            const id = next.id
            say(`Found ${found} page${found === 1 ? "" : "s"} on ${next.title}. Choose which to learn.`, "success", {
              label: "Review",
              onClick: () => go(`${KNOWLEDGE_PATH}?review=${id}`),
            })
          }
          return
        }
        const n = next.chunk_count ?? 0
        if (next.status === "indexed") say(`Your agent learned ${n} fact${n === 1 ? "" : "s"} from ${next.title}`, "success")
        if (next.status === "failed") say(`${next.title} needs attention`, "error")
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_gaps", filter }, () => refresh("gaps"))
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_activity", filter }, () => refresh("kb-activity"))
      .on("postgres_changes", { event: "*", schema: "public", table: "kb_exam_questions", filter }, () => refresh("kb-exam"))
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [account.id, client])

  return null
}
