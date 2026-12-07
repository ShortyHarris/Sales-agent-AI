import { Plus, Trash2 } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Field, Note } from "@/components/FormBits"
import { FormRow, SaveBar } from "@/components/FormLayout"
import { QueryView } from "@/components/states"
import { TagInput } from "@/components/TagInput"
import { Button } from "@/components/ui/button"
import { ChoiceGroup } from "@/components/ui/choice-group"
import { Input, Textarea } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { useLeadSetup, useSaveLeadSetup, type LeadSetup, type Route, type SegmentForm, type Tier } from "./useLeadSetup"

const ROUTES = [
  { value: "talk_to_team", label: "Talk to my team", description: "The agent hands them to you." },
  { value: "self_serve", label: "Self-serve", description: "They sign up or buy on their own." },
  { value: "not_a_fit", label: "Not a fit", description: "Be polite, point them elsewhere." },
] as const

const TIER_OPTIONS: { value: Tier; label: string }[] = [
  { value: "hot", label: "Hot" },
  { value: "warm", label: "Warm" },
  { value: "cold", label: "Cold" },
]

const emptySegment = (): SegmentForm => ({
  id: null,
  name: "",
  who: "",
  good_when: "",
  not_a_fit_when: "",
  min_size: "",
  size_unit: "",
  route: "talk_to_team",
  exceptions: "",
  questions: "",
})

const normalizeEmail = (raw: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw) ? raw.toLowerCase() : null)

function LeadsForm({ initial }: { initial: LeadSetup }) {
  const [form, setForm] = useState(initial)
  const [invalid, setInvalid] = useState<string | null>(null)
  const save = useSaveLeadSetup(initial.segments.flatMap((s) => (s.id ? [s.id] : [])))
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)

  function setSettings<K extends keyof LeadSetup["settings"]>(key: K, value: LeadSetup["settings"][K]) {
    setForm((f) => ({ ...f, settings: { ...f.settings, [key]: value } }))
    setInvalid(null)
    save.reset()
  }
  function setSegment(index: number, patch: Partial<SegmentForm>) {
    setForm((f) => ({ ...f, segments: f.segments.map((s, i) => (i === index ? { ...s, ...patch } : s)) }))
    setInvalid(null)
    save.reset()
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!dirty) return
    const unnamed = form.segments.findIndex((s) => !s.name.trim())
    if (unnamed >= 0) return setInvalid(`Give lead type ${unnamed + 1} a name.`)
    const badSize = form.segments.find((s) => s.min_size.trim() && !/^\d+$/.test(s.min_size.trim()))
    if (badSize) return setInvalid(`Minimum size for ${badSize.name} must be a whole number.`)
    setInvalid(null)
    save.mutate(form)
  }

  const s = form.settings
  return (
    <form onSubmit={submit} noValidate className="max-w-[960px]">
      <div className="divide-y">
        <FormRow title="Your business" hint="The agent uses this to judge every conversation.">
          <Field label="Who you serve">{(id) => <Textarea id={id} rows={3} value={s.who_we_serve} onChange={(e) => setSettings("who_we_serve", e.target.value)} />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Where" hint="Countries or regions you work in.">
              {(id) => <Input id={id} value={s.countries} onChange={(e) => setSettings("countries", e.target.value)} />}
            </Field>
            <Field label="Who you turn away" hint="People who are not worth your team's time.">
              {(id) => <Textarea id={id} rows={2} value={s.turn_away} onChange={(e) => setSettings("turn_away", e.target.value)} />}
            </Field>
          </div>
        </FormRow>

        <FormRow
          title="Types of lead"
          hint="Add one for each kind of customer. A good lead is judged against its own type."
          action={
            <Button type="button" variant="outline" size="sm" onClick={() => setForm((f) => ({ ...f, segments: [...f.segments, emptySegment()] }))}>
              <Plus className="size-4" /> Add type
            </Button>
          }
        >
          {form.segments.length === 0 && <Note>No lead types yet. Without one, your agent only has the answers above to go on.</Note>}
          <div className="space-y-4">
            {form.segments.map((seg, i) => (
              <div key={seg.id ?? `new-${i}`} className="space-y-4 rounded-xl border p-4">
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <Field label="Name">{(id) => <Input id={id} value={seg.name} onChange={(e) => setSegment(i, { name: e.target.value })} />}</Field>
                  </div>
                  <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${seg.name || "lead type"}`} onClick={() => setForm((f) => ({ ...f, segments: f.segments.filter((_, n) => n !== i) }))}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <Field label="Who they are">{(id) => <Input id={id} value={seg.who} onChange={(e) => setSegment(i, { who: e.target.value })} />}</Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="A good lead is">{(id) => <Textarea id={id} rows={3} value={seg.good_when} onChange={(e) => setSegment(i, { good_when: e.target.value })} />}</Field>
                  <Field label="Not a fit when">{(id) => <Textarea id={id} rows={3} value={seg.not_a_fit_when} onChange={(e) => setSegment(i, { not_a_fit_when: e.target.value })} />}</Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Minimum size" hint="Leave empty if size does not matter.">
                    {(id) => <Input id={id} inputMode="numeric" value={seg.min_size} onChange={(e) => setSegment(i, { min_size: e.target.value })} />}
                  </Field>
                  <Field label="Size is counted in" hint="For example beds, units, staff.">
                    {(id) => <Input id={id} value={seg.size_unit} onChange={(e) => setSegment(i, { size_unit: e.target.value })} />}
                  </Field>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[13px] font-medium">What the agent does with them</p>
                  <ChoiceGroup label={`Route for ${seg.name || "this type"}`} className="sm:grid-cols-3" value={seg.route} onValueChange={(v) => setSegment(i, { route: v as Route })} options={ROUTES} />
                </div>
                <Field label="Exceptions" hint="For example: international students contact the team directly.">
                  {(id) => <Input id={id} value={seg.exceptions} onChange={(e) => setSegment(i, { exceptions: e.target.value })} />}
                </Field>
                <Field label="Questions to ask" hint="One per line. The agent asks them naturally, one at a time, after it has helped. It never holds back a price or a purchase.">
                  {(id) => <Textarea id={id} rows={3} value={seg.questions} onChange={(e) => setSegment(i, { questions: e.target.value })} />}
                </Field>
              </div>
            ))}
          </div>
        </FormRow>

        <FormRow title="Alerts" hint="Who hears about new leads, and which ones.">
          <Note>Email sending is not connected yet. Alerts show on your Overview and in the Inbox for now, and the addresses below are kept for when email is turned on.</Note>
          <Field label="Send alerts to">
            {(id) => <TagInput id={id} value={s.alert_emails} onChange={(v) => setSettings("alert_emails", v)} placeholder="name@company.com" normalize={normalizeEmail} invalidMessage="Enter a valid email address." />}
          </Field>
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium">Alert me about</p>
            <div className="flex gap-2" role="group" aria-label="Alert me about">
              {TIER_OPTIONS.map((t) => {
                const on = s.alert_tiers.includes(t.value)
                return (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSettings("alert_tiers", on ? s.alert_tiers.filter((x) => x !== t.value) : [...s.alert_tiers, t.value])}
                    className={cn("rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors duration-150", on ? "border-[var(--accent-mark)] bg-surface" : "text-muted hover:bg-surface/60")}
                  >
                    {t.label} leads
                  </button>
                )
              })}
            </div>
          </div>
          <label className="flex items-center gap-3 text-[13px]">
            <Switch checked={s.daily_summary} onCheckedChange={(v) => setSettings("daily_summary", v)} />
            Daily summary of the day's leads
          </label>
        </FormRow>
      </div>
      <SaveBar dirty={dirty} pending={save.isPending} saved={save.isSuccess} error={invalid ?? save.error} onDiscard={() => { setForm(initial); setInvalid(null); save.reset() }} />
    </form>
  )
}

export function LeadsTab() {
  const query = useLeadSetup()
  return (
    <QueryView query={query} rows={4}>
      {(data) => <LeadsForm key={JSON.stringify(data)} initial={data} />}
    </QueryView>
  )
}
