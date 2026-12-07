import { Link } from "react-router-dom"
import { dialogFooter } from "@/components/ui/dialog"
import Papa from "papaparse"
import { useMemo, useState } from "react"
import { Field, FormError, Note } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAccount } from "@/features/auth/AccountProvider"
import { isHttpUrl } from "@/lib/format"
import { availabilityLabel } from "./labels"
import { callAgent } from "./knowledge/api"
import { useDocs } from "./knowledge/hooks"
import { isWebsite } from "./knowledge/model"
import { useImportProducts, useProducts, type ImportedProduct } from "./useProducts"

type Candidate = ImportedProduct & { key: string; problem: string | null }

const AVAILABILITY_VALUES = ["available", "limited", "coming_soon", "unavailable"]
const MAX_IMPORT = 30

const CSV_TEMPLATE =
  "name,description,price,who_its_for,product_page,checkout_link,availability\n" +
  "\"Starter plan\",\"Everything a new shop needs to sell online.\",\"From $29 a month\",\"Shops with up to 100 products\",https://example.com/starter,https://example.com/buy/starter,available\n"

// Accepts a few spellings per column so exports from other tools work without editing.
const COLUMNS: Record<keyof ImportedProduct, string[]> = {
  name: ["name", "product", "title"],
  description: ["description", "details"],
  price_text: ["price", "price_text"],
  audience: ["who_its_for", "audience", "for"],
  product_url: ["product_page", "product_url", "page", "url"],
  checkout_url: ["checkout_link", "checkout_url", "buy_link"],
  availability: ["availability", "status"],
}

const pick = (row: Record<string, string>, key: keyof ImportedProduct) => {
  const col = COLUMNS[key].find((c) => row[c] !== undefined)
  return col ? String(row[col] ?? "").trim() : ""
}

function toCandidate(p: ImportedProduct, key: string, existing: Set<string>): Candidate {
  const problem = !p.name
    ? "Missing name"
    : existing.has(p.name.toLowerCase())
      ? "Already in your products"
      : p.product_url && !isHttpUrl(p.product_url)
        ? "Product page link must start with http:// or https://"
        : p.checkout_url && !isHttpUrl(p.checkout_url)
          ? "Checkout link must start with http:// or https://"
          : null
  return { ...p, key, problem }
}

export function ImportProducts({ room, onDone }: { room: number; onDone: () => void }) {
  const products = useProducts().data ?? []
  const existing = useMemo(() => new Set(products.map((p) => p.name.toLowerCase())), [products])
  const save = useImportProducts()
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [chosen, setChosen] = useState<Set<string>>(new Set())

  const show = (list: ImportedProduct[], prefix: string) => {
    const next = list.slice(0, MAX_IMPORT).map((p, i) => toCandidate(p, `${prefix}-${i}`, existing))
    setCandidates(next)
    setChosen(new Set(next.filter((c) => !c.problem).map((c) => c.key)))
  }
  const toggle = (key: string) =>
    setChosen((s) => {
      const next = new Set(s)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  const picked = candidates.filter((c) => chosen.has(c.key) && !c.problem)

  return (
    <div className="space-y-4">
      <Tabs defaultValue="website" onValueChange={() => show([], "none")}>
        <TabsList>
          <TabsTrigger value="website">From your website</TabsTrigger>
          <TabsTrigger value="csv">From a CSV file</TabsTrigger>
        </TabsList>
        <TabsContent value="website">
          <WebsiteSource onFound={(list) => show(list, "web")} />
        </TabsContent>
        <TabsContent value="csv">
          <CsvSource onFound={(list) => show(list, "csv")} />
        </TabsContent>
      </Tabs>

      {candidates.length > 0 && (
        <div className="space-y-3">
          <ul className="max-h-[320px] divide-y overflow-y-auto rounded-xl border">
            {candidates.map((c) => (
              <li key={c.key} className="flex items-start gap-3 px-3 py-2.5 text-[13px]">
                <input
                  type="checkbox"
                  aria-label={`Import ${c.name || "this row"}`}
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                  disabled={!!c.problem}
                  checked={chosen.has(c.key) && !c.problem}
                  onChange={() => toggle(c.key)}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {c.name || "Untitled"}
                    {c.price_text && <span className="font-normal text-muted"> · {c.price_text}</span>}
                  </p>
                  {c.audience && <p className="text-muted">For {c.audience}</p>}
                  {c.description && <p className="line-clamp-2 text-muted">{c.description}</p>}
                  {c.availability !== "available" && <p className="text-muted">{availabilityLabel(c.availability)}</p>}
                  {c.problem && <p className="text-danger">{c.problem}</p>}
                </div>
              </li>
            ))}
          </ul>
          <Note>
            {room > 0
              ? picked.length <= room
                ? "They will be switched on."
                : `The first ${room} will be switched on. The others are added switched off, so you can choose later.`
              : "You already have the most active products, so these are added switched off."}{" "}
            Check prices and links before you switch them on.
          </Note>
          <FormError error={save.error} />
          <div className={dialogFooter}>
            <Button type="button" variant="outline" onClick={onDone}>
              Cancel
            </Button>
            <Button type="button" disabled={!picked.length || save.isPending} onClick={() => save.mutate({ items: picked, room }, { onSuccess: onDone })}>
              {save.isPending ? "Adding..." : `Add ${picked.length} ${picked.length === 1 ? "product" : "products"}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function WebsiteSource({ onFound }: { onFound: (list: ImportedProduct[]) => void }) {
  const { account } = useAccount()
  const docs = useDocs().data ?? []
  // A website is one source in Knowledge; its pages are child rows that are learned one by one.
  const sites = useMemo(
    () =>
      docs
        .filter((d) => !d.parent_id && isWebsite(d))
        .map((site) => ({
          site,
          ids: [site, ...docs.filter((d) => d.parent_id === site.id)].filter((d) => d.status === "indexed").map((d) => d.id),
        }))
        .filter((s) => s.ids.length > 0),
    [docs],
  )
  const [chosen, setChosen] = useState<Set<string> | null>(null)
  const selected = chosen ?? new Set(sites.map((s) => s.site.id))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [empty, setEmpty] = useState(false)

  if (sites.length === 0) {
    return (
      <Note>
        Your agent has not learned any web pages yet.{" "}
        <Link to="/agent/knowledge?add=website" className="font-medium text-brand underline-offset-4 hover:underline">
          Add your website
        </Link>
        , wait until it is learned, then come back here.
      </Note>
    )
  }

  async function find() {
    const ids = sites.filter((s) => selected.has(s.site.id)).flatMap((s) => s.ids).slice(0, 80)
    if (!ids.length) return setError("Choose at least one website.")
    setBusy(true)
    setError(null)
    setEmpty(false)
    try {
      const res = await callAgent<{ ok?: boolean; products?: Partial<ImportedProduct>[] }>("product-import", { account_id: account.id, document_ids: ids })
      const list = (res.products ?? []).map((p) => ({
        name: String(p.name ?? ""),
        description: String(p.description ?? ""),
        price_text: String(p.price_text ?? ""),
        audience: String(p.audience ?? ""),
        product_url: String(p.product_url ?? ""),
        checkout_url: "",
        availability: "available",
      }))
      setEmpty(list.length === 0)
      onFound(list)
    } catch {
      setError("We could not read your pages right now. Try again in a minute.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-muted">Pick the websites to read. Your agent looks through the pages it has already learned and lists what you sell.</p>
      <ul className="space-y-1.5">
        {sites.map(({ site, ids }) => (
          <li key={site.id}>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                className="size-4 accent-[var(--accent)]"
                checked={selected.has(site.id)}
                onChange={() => {
                  const next = new Set(selected)
                  if (next.has(site.id)) next.delete(site.id)
                  else next.add(site.id)
                  setChosen(next)
                }}
              />
              <span className="min-w-0 truncate">{site.title || site.source_url}</span>
              <span className="shrink-0 text-muted">
                {ids.length} {ids.length === 1 ? "page" : "pages"}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p className="text-[13px] text-danger">{error}</p>}
      {empty && <p className="text-[13px] text-muted">No products found on those pages. Try another website, or use a CSV file.</p>}
      <Button type="button" size="sm" disabled={busy} onClick={() => void find()}>
        {busy ? "Reading your pages..." : "Find products"}
      </Button>
    </div>
  )
}

function CsvSource({ onFound }: { onFound: (list: ImportedProduct[]) => void }) {
  const [error, setError] = useState<string | null>(null)

  function parse(file: File) {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""),
      complete: (res) => {
        const fields = res.meta.fields ?? []
        if (!COLUMNS.name.some((c) => fields.includes(c))) {
          onFound([])
          return setError("This CSV needs a 'name' column. Download the template to see the format.")
        }
        setError(null)
        onFound(
          res.data.map((row) => {
            const availability = pick(row, "availability").toLowerCase().replace(/\s+/g, "_")
            return {
              name: pick(row, "name").slice(0, 80),
              description: pick(row, "description").slice(0, 600),
              price_text: pick(row, "price_text").slice(0, 60),
              audience: pick(row, "audience").slice(0, 200),
              product_url: pick(row, "product_url"),
              checkout_url: pick(row, "checkout_url"),
              availability: AVAILABILITY_VALUES.includes(availability) ? availability : "available",
            }
          }),
        )
      },
      error: () => setError("We couldn't read that file."),
    })
  }

  return (
    <div className="space-y-3">
      <p className="text-[13px]">
        <a className="underline" download="products-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}>
          Download the template
        </a>
        <span className="text-muted">
          {" "}
          Columns: name, description, price, who_its_for, product_page, checkout_link, availability (available, limited, coming_soon or unavailable). Up to {MAX_IMPORT} rows.
        </span>
      </p>
      <Field label="CSV file">{(id) => <Input id={id} type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && parse(e.target.files[0])} />}</Field>
      {error && <p className="text-[13px] text-danger">{error}</p>}
    </div>
  )
}
