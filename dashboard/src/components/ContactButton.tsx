import { Mail, Phone } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { WhatsAppIcon } from "@/components/WhatsAppIcon"
import type { contactAction } from "@/lib/contact"
import { cn } from "@/lib/utils"

const ICONS = { email: Mail, call: Phone, whatsapp: WhatsAppIcon }

type Props = {
  action: NonNullable<ReturnType<typeof contactAction>>
  name: string
  /** Icon only on narrow screens. */
  compact?: boolean
  variant?: "default" | "outline"
}

export function ContactButton({ action, name, compact, variant = "outline" }: Props) {
  const Icon = ICONS[action.kind]
  return (
    <Button asChild size="sm" variant={variant} className={cn(compact && "w-8 px-0 sm:w-auto sm:px-3")}>
      <a href={action.href} aria-label={`${action.label} ${name}`} {...(action.kind === "whatsapp" && { target: "_blank", rel: "noreferrer" })}>
        <Icon aria-hidden className={cn(action.kind === "whatsapp" && variant === "outline" && "text-[#25d366]")} />
        <span className={cn(compact && "hidden sm:inline")}>{action.label}</span>
      </a>
    </Button>
  )
}
