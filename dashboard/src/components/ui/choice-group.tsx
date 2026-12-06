import * as RadioGroup from "@radix-ui/react-radio-group"
import { cn } from "@/lib/utils"

type Option = { value: string; label: string; description?: string }

type Props = {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: readonly Option[]
  className?: string
}

/** A single choice shown as cards, so every option is visible at once. */
export function ChoiceGroup({ label, value, onValueChange, options, className }: Props) {
  return (
    <RadioGroup.Root aria-label={label} value={value} onValueChange={onValueChange} className={cn("grid gap-2", className)}>
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className="group flex items-start gap-2.5 rounded-xl border p-3 text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:bg-surface/60 data-[state=checked]:border-[var(--accent-mark)] data-[state=checked]:bg-surface/60 motion-safe:active:scale-[0.98]"
        >
          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border bg-canvas group-data-[state=checked]:border-[var(--accent-mark)]">
            <RadioGroup.Indicator className="size-2 rounded-full bg-[var(--accent-mark)] duration-150 animate-in zoom-in-50" />
          </span>
          <span>
            <span className="block font-medium">{option.label}</span>
            {option.description && <span className="block text-xs text-muted">{option.description}</span>}
          </span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
