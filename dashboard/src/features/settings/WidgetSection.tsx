import { useState, type FormEvent } from "react"
import { Disclosure } from "@/components/Disclosure"
import { Field } from "@/components/FormBits"
import { FormRow, SaveBar } from "@/components/FormLayout"
import { TagInput } from "@/components/TagInput"
import { Input } from "@/components/ui/input"
import { useAccount } from "@/features/auth/AccountProvider"
import type { Account } from "@/features/auth/useMemberships"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { isHexColor } from "@/lib/color"
import { ColorField } from "./ColorField"
import { LogoField } from "./LogoField"
import { normalizeDomain, normalizePath } from "./patterns"
import { WidgetPreview } from "./WidgetPreview"

const pathProps = { normalize: normalizePath, invalidMessage: "Enter a path such as /admin*" }

function toForm(account: Account) {
  return {
    name: account.name,
    widget_color: account.widget_color,
    widget_hide_paths: account.widget_hide_paths,
    widget_show_paths: account.widget_show_paths,
    allowed_domains: account.allowed_domains,
  }
}

export function WidgetSection() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  const [form, setForm] = useState(() => toForm(account))
  const colorOk = isHexColor(form.widget_color)
  const dirty = JSON.stringify({ ...form, name: form.name.trim() }) !== JSON.stringify(toForm(account))
  const problem = !colorOk ? "Enter a hex color such as #111318." : !form.name.trim() ? "Enter your business name." : null

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    update.reset()
  }

  function discard() {
    setForm(toForm(account))
    update.reset()
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!dirty || problem) return
    const next = { ...form, name: form.name.trim() }
    setForm(next)
    update.mutate(next)
  }

  return (
    <div className="grid max-w-[1060px] gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <form onSubmit={submit} noValidate>
        <div className="divide-y">
          <FormRow title="Appearance" hint="How the chat looks to visitors.">
            <Field label="Business name" hint="Shown at the top of the chat, and across your dashboard.">{(id) => <Input id={id} required maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />}</Field>
            <ColorField value={form.widget_color} onChange={(v) => set("widget_color", v)} />
            <LogoField />
          </FormRow>
          <FormRow title="Page rules" hint="Which pages the chat appears on.">
            <p className="text-[13px] text-muted">
              {form.widget_show_paths.length ? `Shown only on ${form.widget_show_paths.length} chosen page rules.` : "Shown on every page"}
              {!form.widget_show_paths.length && (form.widget_hide_paths.length ? `, except ${form.widget_hide_paths.length} hidden ones such as sign-in and admin.` : ".")}
            </p>
            <Disclosure label="Change which pages" className="text-sm">
              <div className="space-y-4 pt-2">
            <Field label="Hide on pages" hint="Press Enter to add. * matches anything, so /admin* covers /admin and everything under it.">
              {(id) => <TagInput id={id} placeholder="/admin*" value={form.widget_hide_paths} onChange={(v) => set("widget_hide_paths", v)} {...pathProps} />}
            </Field>
            <Field label="Show only on pages" hint="Leave empty to show on every page that is not hidden. Hide rules win.">
              {(id) => <TagInput id={id} placeholder="/pricing*" value={form.widget_show_paths} onChange={(v) => set("widget_show_paths", v)} {...pathProps} />}
            </Field>
              </div>
            </Disclosure>
          </FormRow>
          <FormRow title="Domains" hint="Websites your widget belongs on.">
            <Disclosure label="Add your domains (optional)" className="text-sm">
              <div className="pt-2">
            <Field label="Allowed domains" hint="Saved to your account. Blocking other domains is not switched on yet.">
              {(id) => (
                <TagInput
                  id={id}
                  placeholder="example.com"
                  value={form.allowed_domains}
                  onChange={(v) => set("allowed_domains", v)}
                  normalize={normalizeDomain}
                  invalidMessage="Enter a domain such as example.com"
                />
              )}
            </Field>
              </div>
            </Disclosure>
          </FormRow>
        </div>
        <SaveBar dirty={dirty} pending={update.isPending} saved={update.isSuccess} error={(dirty ? problem : null) ?? update.error} onDiscard={discard} />
      </form>
      {/* The wrapper stretches to the form's height so the preview can stick inside it. */}
      <div className="order-first xl:order-none">
        <WidgetPreview name={form.name} color={form.widget_color} logoUrl={account.widget_logo_url} />
      </div>
    </div>
  )
}
