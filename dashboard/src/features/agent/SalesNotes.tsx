import { Plus, X } from "@/components/icons"
import { useState } from "react"
import { Field } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Input, Textarea } from "@/components/ui/input"
import { MAX_OBJECTIONS, MAX_SELLING_POINTS, type Objection, type Playbook } from "./useProducts"

type Props = { value: Playbook; onChange: (update: (p: Playbook) => Playbook) => void }

const hasNotes = (p: Playbook) => Boolean(p.who_for || p.not_for || p.push || p.selling_points.length || p.objections.length)

/** How the agent should sell this product. Filled from the website when empty; the owner can change anything. */
export function SalesNotes({ value, onChange }: Props) {
  const [open, setOpen] = useState(() => hasNotes(value))
  const set = (key: "who_for" | "not_for" | "push") => (e: { target: { value: string } }) => {
    const text = e.target.value
    onChange((p) => ({ ...p, [key]: text }))
  }
  const setPoint = (index: number, text: string) =>
    onChange((p) => ({ ...p, selling_points: p.selling_points.map((s, i) => (i === index ? text : s)) }))
  const setObjection = (index: number, key: keyof Objection, text: string) =>
    onChange((p) => ({ ...p, objections: p.objections.map((o, i) => (i === index ? { ...o, [key]: text } : o)) }))

  if (!open) {
    return (
      <div className="space-y-1">
        <p className="font-medium">Sales notes</p>
        <p className="text-xs text-muted">Who this is right for, why it helps and how to answer doubts. The agent uses them in its own words.</p>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          <Plus />
          Add sales notes
        </Button>
      </div>
    )
  }

  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">Sales notes</legend>
      <p className="text-xs text-muted">The agent uses these in its own words. Leave out anything that changes often, like rooms or stock available.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Right for">{(id) => <Input id={id} value={value.who_for} onChange={set("who_for")} placeholder="Small teams that want to start fast." />}</Field>
        <Field label="Not for">{(id) => <Input id={id} value={value.not_for} onChange={set("not_for")} placeholder="Large companies that need a custom setup." />}</Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Why it helps</p>
        {value.selling_points.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input aria-label={`Reason ${i + 1}`} value={s} onChange={(e) => setPoint(i, e.target.value)} />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove reason ${i + 1}`} onClick={() => onChange((p) => ({ ...p, selling_points: p.selling_points.filter((_, n) => n !== i) }))}>
              <X />
            </Button>
          </div>
        ))}
        {value.selling_points.length < MAX_SELLING_POINTS && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange((p) => ({ ...p, selling_points: [...p.selling_points, ""] }))}>
            <Plus />
            Add reason
          </Button>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Common doubts</p>
        {value.objections.map((o, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="grid flex-1 gap-2">
              <Input aria-label={`Doubt ${i + 1}`} placeholder="What people push back with" value={o.objection} onChange={(e) => setObjection(i, "objection", e.target.value)} />
              <Textarea aria-label={`Answer to doubt ${i + 1}`} placeholder="How to answer" value={o.answer} onChange={(e) => setObjection(i, "answer", e.target.value)} />
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove doubt ${i + 1}`} onClick={() => onChange((p) => ({ ...p, objections: p.objections.filter((_, n) => n !== i) }))}>
              <X />
            </Button>
          </div>
        ))}
        {value.objections.length < MAX_OBJECTIONS && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange((p) => ({ ...p, objections: [...p.objections, { objection: "", answer: "" }] }))}>
            <Plus />
            Add doubt
          </Button>
        )}
      </div>
      <Field label="Steer toward" hint="The next step the agent should push for with this product.">
        {(id) => <Input id={id} value={value.push} onChange={set("push")} placeholder="Pick the plan on the pricing page and sign up." />}
      </Field>
    </fieldset>
  )
}
