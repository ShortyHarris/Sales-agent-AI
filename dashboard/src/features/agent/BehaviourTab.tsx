import { useState, type FormEvent } from "react"
import { Field } from "@/components/FormBits"
import { FormRow, SaveBar } from "@/components/FormLayout"
import { ChoiceGroup } from "@/components/ui/choice-group"
import { Input } from "@/components/ui/input"
import { useAccount } from "@/features/auth/AccountProvider"
import type { Account } from "@/features/auth/useMemberships"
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

function toForm(account: Account) {
  return {
    sales_goal: account.sales_goal,
    contact_channel: account.contact_channel,
    pricing_url: account.pricing_url ?? "",
    booking_link: account.booking_link ?? "",
    signup_link: account.signup_link ?? "",
    business_phone: account.business_phone ?? "",
    business_whatsapp: account.business_whatsapp ?? "",
  }
}

function toChanges(form: ReturnType<typeof toForm>) {
  const orNull = (v: string) => v.trim() || null
  return {
    sales_goal: form.sales_goal,
    contact_channel: form.contact_channel,
    pricing_url: orNull(form.pricing_url),
    booking_link: orNull(form.booking_link),
    signup_link: orNull(form.signup_link),
    business_phone: orNull(form.business_phone),
    business_whatsapp: orNull(form.business_whatsapp),
  }
}

export function BehaviourTab() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  const [form, setForm] = useState(() => toForm(account))
  const [invalid, setInvalid] = useState<string | null>(null)
  const dirty = JSON.stringify(toChanges(form)) !== JSON.stringify(toChanges(toForm(account)))

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
    setInvalid(null)
    update.reset()
  }

  function discard() {
    setForm(toForm(account))
    setInvalid(null)
    update.reset()
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!dirty) return
    const bad = LINKS.find((l) => form[l.key].trim() && !isHttpUrl(form[l.key].trim()))
    if (bad) return setInvalid(`${bad.label} must start with http:// or https://`)
    setInvalid(null)
    update.mutate(toChanges(form))
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-[960px]">
      <div className="divide-y">
        <FormRow title="Sales goal" hint="What the agent steers visitors toward.">
          <ChoiceGroup label="Sales goal" className="sm:grid-cols-2" value={form.sales_goal} onValueChange={(v) => set("sales_goal", v)} options={GOALS} />
        </FormRow>
        <FormRow title="Links" hint="Where the agent sends people.">
          <div className="grid gap-4 sm:grid-cols-2">
            {LINKS.map((l) => (
              <Field key={l.key} label={l.label}>
                {(id) => <Input id={id} type="url" placeholder="https://" value={form[l.key]} onChange={(e) => set(l.key, e.target.value)} />}
              </Field>
            ))}
          </div>
        </FormRow>
        <FormRow title="Contact" hint="How people reach your team.">
          <div className="grid gap-4 sm:grid-cols-2">
            {PHONES.map((p) => (
              <Field key={p.key} label={p.label} hint="Include the country code.">
                {(id) => <Input id={id} type="tel" value={form[p.key]} onChange={(e) => set(p.key, e.target.value)} />}
              </Field>
            ))}
          </div>
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium">Preferred contact channel</p>
            <ChoiceGroup
              label="Preferred contact channel"
              className="sm:grid-cols-3"
              value={form.contact_channel}
              onValueChange={(v) => set("contact_channel", v)}
              options={CONTACT_CHANNELS}
            />
          </div>
        </FormRow>
      </div>
      <SaveBar dirty={dirty} pending={update.isPending} saved={update.isSuccess} error={invalid ?? update.error} onDiscard={discard} />
    </form>
  )
}
