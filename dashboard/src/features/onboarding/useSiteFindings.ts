// Once the website is read, asks what it sells and who it serves. Lives in the wizard, so it
// runs even if the owner has already moved past the products step.
import { useEffect } from "react"
import { callAgent } from "@/features/agent/knowledge/api"
import { MAX_ACTIVE_PRODUCTS, type ImportedProduct } from "@/features/agent/useProducts"
import { useAccount } from "@/features/auth/AccountProvider"
import { isHttpUrl } from "@/lib/format"
import { blank, type Customers, type ProductsState } from "./ProductsStep"
import type { SiteReading } from "./useSiteReading"

type Found = { products?: Partial<ImportedProduct>[]; customers?: Partial<Customers> }

export function useSiteFindings(reading: SiteReading, state: ProductsState, setState: (update: (s: ProductsState) => ProductsState) => void) {
  const { account } = useAccount()

  useEffect(() => {
    if (reading.phase !== "done" || state.search !== "idle") return
    setState((s) => ({ ...s, search: "busy" }))
    callAgent<Found>("product-import", { account_id: account.id, document_ids: reading.ids.slice(0, 80) })
      .then((res) => {
        const found = (res.products ?? [])
          .filter((p) => p.name)
          .slice(0, 12)
          .map((p, i) => ({
            ...blank(),
            picked: i < MAX_ACTIVE_PRODUCTS,
            name: String(p.name),
            description: String(p.description ?? ""),
            price_text: String(p.price_text ?? ""),
            audience: String(p.audience ?? ""),
            product_url: isHttpUrl(String(p.product_url ?? "")) ? String(p.product_url) : "",
          }))
        const customers = { who_we_serve: String(res.customers?.who_we_serve ?? ""), turn_away: String(res.customers?.turn_away ?? "") }
        setState((s) => ({ search: "done", drafts: [...s.drafts, ...found], customers }))
      })
      .catch(() => setState((s) => ({ ...s, search: "failed" })))
  }, [reading.phase, reading.ids, state.search, account.id, setState])
}
