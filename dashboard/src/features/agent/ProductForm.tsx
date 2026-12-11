import { dialogFooter } from "@/components/ui/dialog"
import { Plus, X } from "@/components/icons"
import { useState, type FormEvent } from "react"
import { Field, FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Input, Textarea } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { isHttpUrl } from "@/lib/format"
import type { Tables } from "@/types/db"
import { useChangeProduct } from "./knowledge/hooks"
import { AVAILABILITY, GOALS } from "./labels"
import { ProductPageReader } from "./ProductPageReader"
import { SalesNotes } from "./SalesNotes"
import { cleanPlaybook, MAX_ACTIVE_PRODUCTS, MAX_FAQS, readFaqs, readPlaybook, useSaveProduct, type Faq, type Playbook } from "./useProducts"

// The select cannot hold an empty value, so "no override" needs a name.
const DEFAULT_STEP = "default"

type Props = { product: Tables<"products"> | null; canActivate: boolean; onDone: () => void }

export function ProductForm({ product, canActivate, onDone }: Props) {
  const save = useSaveProduct()
  const changeProduct = useChangeProduct()
  // A page read for a product that is not saved yet is learned for the whole business until the product exists.
  const [learnedDocId, setLearnedDocId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price_text: product?.price_text ?? "",
    checkout_url: product?.checkout_url ?? "",
    next_step: product?.next_step ?? DEFAULT_STEP,
    audience: product?.audience ?? "",
    product_url: product?.product_url ?? "",
    availability: product?.availability ?? "available",
  })
  const [faqs, setFaqs] = useState<Faq[]>(() => readFaqs(product?.faqs))
  const setFaq = (index: number, key: keyof Faq, value: string) =>
    setFaqs((list) => list.map((f, i) => (i === index ? { ...f, [key]: value } : f)))
  const [playbook, setPlaybook] = useState<Playbook>(() => readPlaybook(product?.playbook))
  const [active, setActive] = useState(product ? product.active : canActivate)
  const [invalid, setInvalid] = useState<string | null>(null)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function submit(e: FormEvent) {
    e.preventDefault()
    const url = form.checkout_url.trim()
    if (!form.name.trim()) return setInvalid("Enter a name.")
    const pageUrl = form.product_url.trim()
    if (url && !isHttpUrl(url)) return setInvalid("Checkout link must start with http:// or https://")
    if (pageUrl && !isHttpUrl(pageUrl)) return setInvalid("Product page link must start with http:// or https://")
    // A half-filled question is dropped rather than saved as a blank answer.
    const cleanFaqs = faqs.map((f) => ({ q: f.q.trim(), a: f.a.trim() })).filter((f) => f.q && f.a)
    setInvalid(null)
    save.mutate(
      {
        id: product?.id ?? null,
        values: {
          name: form.name.trim(),
          description: form.description.trim() || null,
          price_text: form.price_text.trim() || null,
          checkout_url: url || null,
          next_step: form.next_step === DEFAULT_STEP ? null : form.next_step,
          audience: form.audience.trim() || null,
          product_url: pageUrl || null,
          availability: form.availability,
          faqs: cleanFaqs,
          playbook: cleanPlaybook(playbook),
          active,
        },
      },
      {
        onSuccess: (savedId) => {
          if (!product && learnedDocId && savedId) changeProduct.mutate({ ids: [learnedDocId], productId: savedId })
          onDone()
        },
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <ProductPageReader
        url={form.product_url}
        onUrlChange={(product_url) => setForm((f) => ({ ...f, product_url }))}
        productId={product?.id ?? null}
        current={{ name: form.name, description: form.description, price_text: form.price_text, audience: form.audience, faqs }}
        onLearned={setLearnedDocId}
        onApply={(fields, found) => {
          setForm((f) => ({ ...f, ...fields }))
          setFaqs((list) => {
            const kept = list.filter((x) => x.q.trim() || x.a.trim())
            const known = new Set(kept.map((x) => x.q.trim().toLowerCase()))
            return [...kept, ...found.filter((x) => !known.has(x.q.trim().toLowerCase()))].slice(0, MAX_FAQS)
          })
        }}
      />
      <Field label="Name">{(id) => <Input id={id} required value={form.name} onChange={set("name")} />}</Field>
      <Field label="Description">{(id) => <Textarea id={id} value={form.description} onChange={set("description")} />}</Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Price" hint="Shown as written, for example: From $49 a month.">
          {(id) => <Input id={id} value={form.price_text} onChange={set("price_text")} />}
        </Field>
        <Field label="Next step">
          {(id) => (
            <Select
              id={id}
              value={form.next_step}
              onValueChange={(next_step) => setForm((f) => ({ ...f, next_step }))}
              options={[{ value: DEFAULT_STEP, label: "Use the account sales goal" }, ...GOALS]}
            />
          )}
        </Field>
      </div>
      <Field label="Who it is for" hint="The agent uses this to match the product to the visitor.">
        {(id) => <Input id={id} value={form.audience} onChange={set("audience")} placeholder="For example: Landlords with 40 or more beds." />}
      </Field>
      <Field label="Checkout link" hint="Where visitors pay. Shown as the Buy button on the product card in chat.">
        {(id) => <Input id={id} type="url" value={form.checkout_url} onChange={set("checkout_url")} />}
      </Field>
      <Field label="Availability">
        {(id) => (
          <Select
            id={id}
            value={form.availability}
            onValueChange={(availability) => setForm((f) => ({ ...f, availability }))}
            options={[...AVAILABILITY]}
          />
        )}
      </Field>
      <fieldset className="space-y-2">
        <legend className="font-medium">Common questions</legend>
        <p className="text-xs text-muted">Short answers the agent can give without looking anything up.</p>
        {faqs.map((f, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="grid flex-1 gap-2">
              <Input aria-label={`Question ${i + 1}`} placeholder="Question" value={f.q} onChange={(e) => setFaq(i, "q", e.target.value)} />
              <Textarea aria-label={`Answer ${i + 1}`} placeholder="Answer" value={f.a} onChange={(e) => setFaq(i, "a", e.target.value)} />
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove question ${i + 1}`} onClick={() => setFaqs((list) => list.filter((_, n) => n !== i))}>
              <X />
            </Button>
          </div>
        ))}
        {faqs.length < MAX_FAQS && (
          <Button type="button" variant="outline" size="sm" onClick={() => setFaqs((list) => [...list, { q: "", a: "" }])}>
            <Plus />
            Add question
          </Button>
        )}
      </fieldset>
      <SalesNotes value={playbook} onChange={setPlaybook} />
      <label className="flex items-center gap-2">
        <Switch checked={active} disabled={!active && !canActivate} onCheckedChange={setActive} />
        <span>Active</span>
        {!active && !canActivate && <span className="text-xs text-muted">Limit of {MAX_ACTIVE_PRODUCTS} reached</span>}
      </label>
      <FormError error={invalid ?? save.error} />
      <div className={dialogFooter}>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving" : "Save"}
        </Button>
      </div>
    </form>
  )
}
