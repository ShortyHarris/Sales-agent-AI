import { Field } from "@/components/FormBits"
import { Input } from "@/components/ui/input"
import { toSixDigitHex } from "@/lib/color"

export function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Field label="Color">
      {(id) => (
        <div className="flex gap-2">
          <input
            type="color"
            aria-label="Pick a color"
            value={toSixDigitHex(value)}
            onChange={(e) => onChange(e.target.value)}
            className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border bg-panel p-1"
          />
          <Input id={id} value={value} maxLength={7} onChange={(e) => onChange(e.target.value.trim())} />
        </div>
      )}
    </Field>
  )
}
