import { useState, type FormEvent } from "react"
import { Field, FormError } from "@/components/FormBits"
import { SaveButton } from "@/components/SaveButton"
import { TagInput } from "@/components/TagInput"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAccount } from "@/features/auth/AccountProvider"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { isHexColor } from "@/lib/color"
import { ColorField } from "./ColorField"
import { LogoField } from "./LogoField"
import { normalizeDomain, normalizePath } from "./patterns"
import { WidgetPreview } from "./WidgetPreview"

const pathProps = { normalize: normalizePath, invalidMessage: "Enter a path such as /admin*" }

export function WidgetSection() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  const [form, setForm] = useState({
    name: account.name,
    widget_color: account.widget_color,
    widget_hide_paths: account.widget_hide_paths,
    widget_show_paths: account.widget_show_paths,
    allowed_domains: account.allowed_domains,
  })

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    update.reset()
  }

  const colorOk = isHexColor(form.widget_color)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (colorOk && form.name.trim()) update.mutate({ ...form, name: form.name.trim() })
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader title="Widget" />
        <form onSubmit={submit} className="space-y-4 p-4">
          <Field label="Name">{(id) => <Input id={id} required maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />}</Field>
          <ColorField value={form.widget_color} onChange={(v) => set("widget_color", v)} />
          <LogoField />
          <Field label="Hide on pages" hint="Press Enter to add. * matches anything, so /admin* covers /admin and everything under it.">
            {(id) => <TagInput id={id} placeholder="/admin*" value={form.widget_hide_paths} onChange={(v) => set("widget_hide_paths", v)} {...pathProps} />}
          </Field>
          <Field label="Show only on pages" hint="Leave empty to show on every page that is not hidden. Hide rules win.">
            {(id) => <TagInput id={id} placeholder="/pricing*" value={form.widget_show_paths} onChange={(v) => set("widget_show_paths", v)} {...pathProps} />}
          </Field>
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
          <FormError error={colorOk ? update.error : "Enter a hex color such as #111318."} />
          <SaveButton pending={update.isPending} saved={update.isSuccess} disabled={!colorOk} />
        </form>
      </Card>
      <WidgetPreview name={form.name} color={form.widget_color} logoUrl={account.widget_logo_url} />
    </div>
  )
}
