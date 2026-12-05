import { useState, type FormEvent } from "react"
import { Field, FormError } from "@/components/FormBits"
import { SaveButton } from "@/components/SaveButton"
import { Card, CardHeader } from "@/components/ui/card"
import { Input, Select } from "@/components/ui/input"
import { useAccount } from "@/features/auth/AccountProvider"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { isHttpUrl } from "@/lib/format"
import { CONTACT_CHANNELS, GOALS } from "./labels"

const LINKS = [
  { key: "pricing_url", label: "Pricing page" },
  { key: "booking_link", label: "Booking link" },
  { key: "signup_link", label: "Sign up link" },
] as const

const PHONES = [
  { key: "business_phone", label: "Business phone" },
  { key: "business_whatsapp", label: "Business WhatsApp" },
] as const

export function BehaviourTab() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  const [form, setForm] = useState({
    sales_goal: account.sales_goal,
    contact_channel: account.contact_channel,
    pricing_url: account.pricing_url ?? "",
    booking_link: account.booking_link ?? "",
    signup_link: account.signup_link ?? "",
    business_phone: account.business_phone ?? "",
    business_whatsapp: account.business_whatsapp ?? "",
  })
  const [invalid, setInvalid] = useState<string | null>(null)

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
    update.reset()
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const bad = LINKS.find((l) => form[l.key].trim() && !isHttpUrl(form[l.key].trim()))
    if (bad) return setInvalid(`${bad.label} must start with http:// or https://`)
    setInvalid(null)
    const orNull = (v: string) => v.trim() || null
    update.mutate({
      sales_goal: form.sales_goal,
      contact_channel: form.contact_channel,
      pricing_url: orNull(form.pricing_url),
      booking_link: orNull(form.booking_link),
      signup_link: orNull(form.signup_link),
      business_phone: orNull(form.business_phone),
      business_whatsapp: orNull(form.business_whatsapp),
    })
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader title="Behaviour" />
      <form onSubmit={submit} className="space-y-3 p-4">
        <Field label="Sales goal" hint="What the agent steers visitors toward.">
          {(id) => (
            <Select id={id} value={form.sales_goal} onChange={(e) => set("sales_goal", e.target.value)}>
              {GOALS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {LINKS.map((l) => (
          <Field key={l.key} label={l.label}>
            {(id) => <Input id={id} type="url" placeholder="https://" value={form[l.key]} onChange={(e) => set(l.key, e.target.value)} />}
          </Field>
        ))}
        {PHONES.map((p) => (
          <Field key={p.key} label={p.label} hint="Include the country code.">
            {(id) => <Input id={id} type="tel" value={form[p.key]} onChange={(e) => set(p.key, e.target.value)} />}
          </Field>
        ))}
        <Field label="Preferred contact channel">
          {(id) => (
            <Select id={id} value={form.contact_channel} onChange={(e) => set("contact_channel", e.target.value)}>
              {CONTACT_CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <FormError error={invalid ?? update.error} />
        <SaveButton pending={update.isPending} saved={update.isSuccess} />
      </form>
    </Card>
  )
}
