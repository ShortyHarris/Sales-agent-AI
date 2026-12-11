// Once the website is read and the owner has saved products and customers, fills the fields
// that are still empty (contact details, customer kinds, product next steps, questions and
// sales notes) from the website. It never changes anything the owner typed.
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { useToast } from "@/components/Toast"
import { callAgent } from "@/features/agent/knowledge/api"
import { useAccount } from "@/features/auth/AccountProvider"
import type { SiteReading } from "./useSiteReading"

const DONE_KEY = "dashboard.setupFill."

export function useSetupFill(reading: SiteReading, ready: boolean) {
  const { account } = useAccount()
  const client = useQueryClient()
  const toast = useToast()
  const asked = useRef(new Set<string>())

  useEffect(() => {
    if (!ready || reading.phase !== "done") return
    const key = DONE_KEY + account.id
    // Once per business in this browser; the helper itself also skips fields it filled before.
    if (localStorage.getItem(key) || asked.current.has(account.id)) return
    asked.current.add(account.id)
    callAgent<{ filled?: number }>("setup-helper", { account_id: account.id, mode: "save" })
      .then((res) => {
        localStorage.setItem(key, new Date().toISOString())
        const filled = Number(res.filled) || 0
        if (!filled) return
        void client.invalidateQueries({ queryKey: ["account", account.id] })
        toast(`We filled ${filled} empty field${filled === 1 ? "" : "s"} from your website. You can change them in Agent.`, "success")
      })
      // Optional extra: if it fails, setup still works and the owner fills fields by hand.
      .catch((e) => console.warn("Setup helper did not run", e))
  }, [ready, reading.phase, account.id, client, toast])
}
