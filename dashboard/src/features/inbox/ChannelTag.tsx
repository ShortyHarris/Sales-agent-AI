import { Globe, Mail, MessageSquare } from "@/components/icons"
import { cn } from "@/lib/utils"
import { channelLabel } from "./labels"

const ICONS: Record<string, typeof Globe> = { chat_widget: Globe, email: Mail }

/** Where the conversation came from, next to the contact's name. */
export function ChannelTag({ channel, className }: { channel: string; className?: string }) {
  const Icon = ICONS[channel] ?? MessageSquare
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-md border border-line px-1.5 py-px text-xs text-muted", className)}>
      <Icon className="size-3" aria-hidden />
      {channelLabel(channel)}
    </span>
  )
}
