import { useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey } from "@/lib/query"
import { supabase } from "@/lib/supabase"

/** Refreshes data when new threads or messages arrive for the current account. */
export function useInboxRealtime() {
  const { account } = useAccount()
  const client = useQueryClient()

  useEffect(() => {
    const refresh = (...parts: string[]) => void client.invalidateQueries({ queryKey: accountKey(account.id, ...parts) })
    const filter = `account_id=eq.${account.id}`
    const channel = supabase
      .channel(`inbox:${account.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "threads", filter }, () => {
        refresh("threads")
        refresh("kpis")
        refresh("per-day")
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter }, (payload) => {
        const threadId: unknown = payload.new["thread_id"]
        if (typeof threadId === "string") {
          refresh("messages", threadId)
          refresh("thread", threadId)
        }
        refresh("threads")
        // A thread starts counting with its first visitor message.
        if (payload.new["role"] === "user") {
          refresh("kpis")
          refresh("per-day")
        }
      })
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [account.id, client])
}
