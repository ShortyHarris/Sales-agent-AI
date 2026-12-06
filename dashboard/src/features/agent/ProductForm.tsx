import { useState, type FormEvent } from "react"
import { Field, FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Input, Textarea } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { isHttpUrl } from "@/lib/format"
import type { Tables } from "@/types/db"
import { GOALS } from "./labels"
import { MAX_ACTIVE_PRODUCTS, useSaveProduct } from "./useProducts"

// The select cannot hold an empty value, so "no override" needs a name.
const DEFAULT_STEP = "default"

type Props = { product: Tables<"products"> | null; canActivate: boolean; onDone: () => void }

export function ProductForm({ product, canActivate, onDone }: Props) {
  const save = useSaveProduct()
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price_text: product?.price_text ?? "",
    checkout_url: product?.checkout_url ?? "",
    next_step: product?.next_step ?? DEFAULT_STEP,
  })
  const [active, setActive] = useState(product ? product.active : canActivate)
  const [invalid, setInvalid] = useState<string | null>(null)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function submit(e: FormEvent) {
    e.preventDefault()
    const url = form.checkout_url.trim()
    if (!form.name.trim()) return setInvalid("Enter a name.")
    if (url && !isHttpUrl(url)) return setInvalid("Checkout link must start with http:// or https://")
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
          active,
        },
      },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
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
      <Field label="Checkout link">{(id) => <Input id={id} type="url" value={form.checkout_url} onChange={set("checkout_url")} />}</Field>
      <label className="flex items-center gap-2">
        <Switch checked={active} disabled={!active && !canActivate} onCheckedChange={setActive} />
        <span>Active</span>
        {!active && !canActivate && <span className="text-xs text-muted">Limit of {MAX_ACTIVE_PRODUCTS} reached</span>}
      </label>
      <FormError error={invalid ?? save.error} />
      <div className="flex justify-end gap-2">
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
