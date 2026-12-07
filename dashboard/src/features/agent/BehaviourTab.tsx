import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Field, Note } from "@/components/FormBits"
import { FormRow, SaveBar } from "@/components/FormLayout"
import { ChoiceGroup } from "@/components/ui/choice-group"
import { Input } from "@/components/ui/input"
import { useAccount } from "@/features/auth/AccountProvider"
import type { Account } from "@/features/auth/useMemberships"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { normaliseUrl } from "@/lib/format"
import { CONTACT_CHANNELS, GOALS } from "./labels"

const LINKS = [
  { key: "pricing_url", goal: "checkout", label: "Pricing page", hint: "Ready buyers are sent here to pay." },
  { key: "booking_link", goal: "book_call", label: "Booking link", hint: "Where visitors pick a time to talk." },
  { key: "signup_link", goal: "signup", label: "Sign-up link", hint: "Where visitors create an account." },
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
  const goalLink = LINKS.find((l) => l.goal === form.sales_goal)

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
    const next = { ...form }
    for (const link of LINKS) {
      if (!next[link.key].trim()) continue
      const url = normaliseUrl(next[link.key])
      if (!url) return setInvalid(`Check the ${link.label.toLowerCase()}: it should look like example.com/page.`)
      next[link.key] = url
    }
    setInvalid(null)
    setForm(next)
    update.mutate(toChanges(next))
  }

  const linkField = (link: (typeof LINKS)[number]) => (
    <Field key={link.key} label={link.label} hint={link.hint}>
      {(id) => <Input id={id} inputMode="url" placeholder="example.com/page" value={form[link.key]} onChange={(e) => set(link.key, e.target.value)} />}
    </Field>
  )

  return (
    <form onSubmit={submit} noValidate className="max-w-[960px]">
      <div className="divide-y">
        <FormRow title="Sales goal" hint="What the agent steers visitors toward.">
          <ChoiceGroup label="Sales goal" className="sm:grid-cols-2" value={form.sales_goal} onValueChange={(v) => set("sales_goal", v)} options={GOALS} />
          {goalLink && linkField(goalLink)}
          {goalLink && !form[goalLink.key].trim() && <Note>Without this link your agent has nowhere to send a ready visitor.</Note>}
        </FormRow>
        <FormRow title="Follow-up" hint="How you get back to interested visitors.">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">What should the agent ask visitors for?</p>
            <ChoiceGroup
              label="What should the agent ask visitors for?"
              className="sm:grid-cols-3"
              value={form.contact_channel}
              onValueChange={(v) => set("contact_channel", v)}
              options={CONTACT_CHANNELS}
            />
          </div>
        </FormRow>
        <FormRow title="Your numbers" hint="The agent can give these to visitors. Include the country code.">
          <div className="grid gap-4 sm:grid-cols-2">
            {PHONES.map((p) => (
              <Field key={p.key} label={p.label}>
                {(id) => <Input id={id} type="tel" autoComplete="tel" placeholder="+260 97 000 0000" value={form[p.key]} onChange={(e) => set(p.key, e.target.value)} />}
              </Field>
            ))}
          </div>
        </FormRow>
        <FormRow title="Other links" hint="Used when a visitor asks for them.">
          <div className="grid gap-4 sm:grid-cols-2">{LINKS.filter((l) => l !== goalLink).map(linkField)}</div>
          <p className="text-[13px] text-muted">
            Want to see how it answers?{" "}
            <Link to="/agent/test" className="font-medium text-brand underline-offset-4 hover:underline">
              Test your agent
            </Link>
          </p>
        </FormRow>
      </div>
      <SaveBar dirty={dirty} pending={update.isPending} saved={update.isSuccess} error={invalid ?? update.error} onDiscard={discard} />
    </form>
  )
}
