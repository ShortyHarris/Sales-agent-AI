import * as SwitchPrimitive from "@radix-ui/react-switch"
import type { ComponentProps } from "react"

export function Switch(props: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className="inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-[#d1d5db] transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50 data-[state=checked]:bg-emerald-600"
      {...props}
    >
      <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out data-[state=checked]:translate-x-[18px]" />
    </SwitchPrimitive.Root>
  )
}
