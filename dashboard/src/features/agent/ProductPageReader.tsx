import { Sparkles } from "@/components/icons"
import { useEffect, useState } from "react"
import { Field } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAccount } from "@/features/auth/AccountProvider"
import { isHttpUrl } from "@/lib/format"
import { callAgent } from "./knowledge/api"
import { useCreateDocuments, useDocs } from "./knowledge/hooks"
import type { Faq } from "./useProducts"

export type PageFindings = { name: string; description: string; price_text: string; audience: string; faqs: Faq[] }
type Current = { name: string; description: string; price_text: string; audience: string; faqs: Faq[] }
type FieldKey = "name" | "description" | "price_text" | "audience"

const LABELS: Record<FieldKey, string> = { name: "Name", description: "Description", price_text: "Price", audience: "Who it is for" }
const sameUrl = (a: string | null, b: string) => (a ?? "").replace(/\/+$/, "").toLowerCase() === b.replace(/\/+$/, "").toLowerCase()

type Props = {
  url: string
  onUrlChange: (url: string) => void
  productId: string | null
  current: Current
  /** Called with only what the owner ticked. */
  onApply: (fields: Partial<Record<FieldKey, string>>, faqs: Faq[]) => void
  /** The page is also added to Knowledge, so the agent learns everything on it. A new product links it on save. */
  onLearned: (documentId: string) => void
}

/**
 * Reads the product's page so the owner does not type everything by hand.
 * The page is learned through Knowledge (which handles pages built with JavaScript), then the details are pulled out
 * and shown for review. Nothing changes on the form until the owner picks what to use.
 */
export function ProductPageReader({ url, onUrlChange, productId, current, onApply, onLearned }: Props) {
  const { account } = useAccount()
  const docs = useDocs().data ?? []
  const create = useCreateDocuments()
  const [docId, setDocId] = useState<string | null>(null)
  const [phase, setPhase] = useState<"idle" | "learning" | "reading" | "review">("idle")
  const [error, setError] = useState<string | null>(null)
  const [found, setFound] = useState<PageFindings | null>(null)
  const [pickedFields, setPickedFields] = useState<Set<FieldKey>>(new Set())
  const [pickedFaqs, setPickedFaqs] = useState<Set<number>>(new Set())

  const doc = docId ? docs.find((d) => d.id === docId) : undefined

  // Once Knowledge has learned the page, pull the product details out of it.
  useEffect(() => {
    if (phase !== "learning" || !doc) return
    if (doc.status === "failed") {
      setPhase("idle")
      setError(doc.error || "We could not read that page. Check the link and try again.")
      return
    }
    if (doc.status !== "indexed") return
    setPhase("reading")
    const ids = [doc.id, ...docs.filter((d) => d.parent_id === doc.id && d.status === "indexed").map((d) => d.id)]
    callAgent<{ product?: PageFindings | null; empty?: boolean }>("product-import", { account_id: account.id, document_ids: ids, mode: "details", product_name: current.name })
      .then((res) => {
        const p = res.product
        if (!p || (!p.name && !p.description && !p.price_text && !p.audience && !(p.faqs ?? []).length)) {
          setPhase("idle")
          setError("We read the page but found no product details on it. Your agent still learned the page.")
          return
        }
        const faqs = (p.faqs ?? []).filter((f) => f.q && f.a)
        const known = new Set(current.faqs.map((f) => f.q.trim().toLowerCase()))
        setFound({ ...p, faqs })
        // Tick what fills an empty field; leave what would overwrite the owner's own text for them to decide.
        setPickedFields(new Set((Object.keys(LABELS) as FieldKey[]).filter((k) => p[k] && !current[k].trim())))
        setPickedFaqs(new Set(faqs.map((f, i) => (known.has(f.q.trim().toLowerCase()) ? -1 : i)).filter((i) => i >= 0)))
        setPhase("review")
      })
      .catch(() => {
        setPhase("idle")
        setError("We could not read the page details right now. Try again in a minute.")
      })
    // `current` is read once when the page finishes learning, on purpose.
  }, [phase, doc?.status, doc?.id])

  async function read() {
    const value = url.trim()
    setError(null)
    setFound(null)
    if (!isHttpUrl(value)) return setError("Enter the full page link, starting with http:// or https://")
    const existing = docs.find((d) => !d.parent_id && sameUrl(d.source_url, value) && d.status !== "failed")
    if (existing?.status === "awaiting_review") return setError("That site is waiting for you to choose its pages, under Knowledge. Do that first, or paste the link to one product page.")
    if (existing) {
      setDocId(existing.id)
      setPhase("learning")
      return
    }
    try {
      const u = new URL(value)
      const [made] = await create.mutateAsync([
        { source_type: "url", source_url: value, title: u.hostname + (u.pathname === "/" ? "" : u.pathname), product_id: productId, linkable: true, refresh_interval: "weekly" },
      ])
      setDocId(made.id)
      onLearned(made.id)
      setPhase("learning")
    } catch {
      setError("We could not add that page. Try again.")
    }
  }

  const toggleField = (k: FieldKey) => setPickedFields((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })
  const toggleFaq = (i: number) => setPickedFaqs((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const busy = phase === "learning" || phase === "reading"

  return (
    <div className="space-y-3 rounded-xl border p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Product page link" hint="Paste the page about this product. We read it and fill the form for you to check.">
            {(id) => <Input id={id} type="url" value={url} onChange={(e) => onUrlChange(e.target.value)} placeholder="https://yourwebsite.com/product" />}
          </Field>
        </div>
        <Button type="button" variant="outline" disabled={busy || !url.trim()} onClick={() => void read()} className="self-start sm:mb-[22px] sm:self-auto">
          <Sparkles />
          {phase === "learning" ? "Reading the page..." : phase === "reading" ? "Finding details..." : "Read this page"}
        </Button>
      </div>
      {busy && <p className="text-[13px] text-muted">This usually takes under a minute. You can keep editing while it works.</p>}
      {error && <p className="text-[13px] text-danger">{error}</p>}

      {phase === "review" && found && (
        <div className="space-y-3 text-[13px]">
          <p className="font-medium">Found on the page. Tick what to use, then check it below.</p>
          <ul className="space-y-2">
            {(Object.keys(LABELS) as FieldKey[])
              .filter((k) => found[k])
              .map((k) => (
                <li key={k}>
                  <label className="flex items-start gap-2">
                    <input type="checkbox" className="mt-0.5 size-4 accent-[var(--accent)]" checked={pickedFields.has(k)} onChange={() => toggleField(k)} />
                    <span className="min-w-0">
                      <span className="text-muted">
                        {LABELS[k]}
                        {current[k].trim() && current[k].trim() !== found[k] ? " (replaces what you typed)" : ""}:{" "}
                      </span>
                      <span className="break-words">{found[k]}</span>
                    </span>
                  </label>
                </li>
              ))}
          </ul>
          {found.faqs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-muted">Common questions</p>
              {found.faqs.map((f, i) => (
                <label key={i} className="flex items-start gap-2">
                  <input type="checkbox" className="mt-0.5 size-4 accent-[var(--accent)]" checked={pickedFaqs.has(i)} onChange={() => toggleFaq(i)} />
                  <span className="min-w-0 break-words">
                    <span className="font-medium">{f.q}</span> <span className="text-muted">{f.a}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setPhase("idle")}>
              Not now
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!pickedFields.size && !pickedFaqs.size}
              onClick={() => {
                const fields: Partial<Record<FieldKey, string>> = {}
                pickedFields.forEach((k) => (fields[k] = found[k]))
                onApply(fields, found.faqs.filter((_, i) => pickedFaqs.has(i)))
                setPhase("idle")
              }}
            >
              Use selected
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
