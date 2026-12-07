import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown } from "@/components/icons"

type Props = {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: readonly { value: string; label: string }[]
}

export function Select({ id, value, onValueChange, options }: Props) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        id={id}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-panel px-3 text-left text-sm transition-[border-color,box-shadow] duration-150 hover:border-ink/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 data-[state=open]:border-brand"
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon>
          <ChevronDown className="size-4 text-muted" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          // Above dialogs (z-50), growing from the trigger.
          className="z-[60] max-h-[var(--radix-select-content-available-height)] w-[var(--radix-select-trigger-width)] origin-[--radix-select-content-transform-origin] overflow-hidden rounded-xl border bg-panel shadow-lg duration-150 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2 py-1.5 outline-none data-[highlighted]:bg-surface"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="size-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
