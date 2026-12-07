// Step 2: tick and correct what we found on the website, or add by hand.
import { useEffect, useState } from "react"
import { Plus } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { callAgent } from "@/features/agent/knowledge/api"
import { MAX_ACTIVE_PRODUCTS, useImportProducts, useProducts, type ImportedProduct } from "@/features/agent/useProducts"
import { useAccount } from "@/features/auth/AccountProvider"
import { errorMessage, isHttpUrl } from "@/lib/format"
import { ReadingStatus } from "./ReadingStatus"
import { Shell } from "./Shell"
import type { SiteReading } from "./useSiteReading"

export type Draft = ImportedProduct & { key: string; picked: boolean }

const blank = (): Draft => ({ key: crypto.randomUUID(), picked: true, name: "", description: "", price_text: "", audience: "", product_url: "", checkout_url: "", availability: "available" })

/** Kept by the wizard, so going back and forth does not lose the list or search twice. */
export type ProductsState = { drafts: Draft[]; search: "idle" | "busy" | "done" | "failed" }

type Props = {
  state: ProductsState
  setState: (update: (s: ProductsState) => ProductsState) => void
  reading: SiteReading
  onStep: (step: number) => void
}

export function ProductsStep({ state, setState, reading, onStep }: Props) {
  const { account } = useAccount()
  const products = useProducts().data ?? []
  const save = useImportProducts()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (reading.phase !== "done" || state.search !== "idle") return
    setState((s) => ({ ...s, search: "busy" }))
    callAgent<{ products?: Partial<ImportedProduct>[] }>("product-import", { account_id: account.id, document_ids: reading.ids.slice(0, 80) })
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
        setState((s) => ({ search: "done", drafts: [...s.drafts, ...found] }))
      })
      .catch(() => setState((s) => ({ ...s, search: "failed" })))
  }, [reading.phase, reading.ids, state.search, account.id, setState])

  const edit = (key: string, changes: Partial<Draft>) => setState((s) => ({ ...s, drafts: s.drafts.map((d) => (d.key === key ? { ...d, ...changes } : d)) }))
  const known = new Set(products.map((p) => p.name.trim().toLowerCase()))
  const fresh = state.drafts.filter((d) => !known.has(d.name.trim().toLowerCase()))
  const picked = fresh.filter((d) => d.picked && d.name.trim())

  async function next() {
    setError(null)
    try {
      const active = products.filter((p) => p.active).length
      if (picked.length) await save.mutateAsync({ items: picked, room: Math.max(0, MAX_ACTIVE_PRODUCTS - active) })
      setState((s) => ({ ...s, drafts: [] }))
      onStep(3)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const searching = reading.phase === "finding" || reading.phase === "reading" || state.search === "busy"

  return (
    <Shell
      step={2}
      title="What do you sell?"
      subtitle="Untick anything wrong and fix names or prices. Your agent recommends only what is here."
      exitTo="/overview"
      onBack={() => onStep(1)}
      onSkip={() => onStep(3)}
      onNext={() => void next()}
      busy={save.isPending}
      nextLabel={save.isPending ? "Saving" : "Continue"}
      error={error}
    >
      <ReadingStatus reading={reading} />
      {products.length > 0 && <p className="text-[13px] text-muted">Already added: {products.map((p) => p.name).join(", ")}</p>}

      {fresh.length > 0 && (
        <ul className="space-y-2">
          {fresh.map((d) => (
            <li key={d.key} className="flex gap-3 rounded-xl border p-3">
              <input type="checkbox" aria-label={`Add ${d.name || "this product"}`} className="mt-2.5 size-4 shrink-0 accent-[var(--accent)]" checked={d.picked} onChange={(e) => edit(d.key, { picked: e.target.checked })} />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
                  <Input aria-label="Product name" placeholder="Name" maxLength={120} value={d.name} onChange={(e) => edit(d.key, { name: e.target.value })} />
                  <Input aria-label="Price" placeholder="Price" maxLength={120} value={d.price_text} onChange={(e) => edit(d.key, { price_text: e.target.value })} />
                </div>
                {d.description && <p className="line-clamp-2 text-[13px] text-muted">{d.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {searching && (
        <p role="status" className="rounded-xl border border-dashed p-4 text-center text-[13px] text-muted motion-safe:animate-pulse">
          Looking for your products. You can add them yourself or skip, and we keep reading.
        </p>
      )}
      {!searching && !fresh.length && !products.length && (
        <p className="rounded-xl border border-dashed p-4 text-center text-[13px] text-muted">
          {state.search === "done" ? "We did not find products on your website. Add the main one yourself." : "Add your main product or service."}
        </p>
      )}

      <Button variant="outline" size="sm" onClick={() => setState((s) => ({ ...s, drafts: [...s.drafts, blank()] }))}>
        <Plus />
        Add one myself
      </Button>
      {picked.length > MAX_ACTIVE_PRODUCTS && <p className="text-[13px] text-muted">Your agent can promote {MAX_ACTIVE_PRODUCTS} at a time. The rest are saved switched off.</p>}
    </Shell>
  )
}
