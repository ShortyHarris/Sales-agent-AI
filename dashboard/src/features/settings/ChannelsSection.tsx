import { Mail, MessageCircle, MessageSquareText } from "@/components/icons"
import type { ComponentType, SVGProps } from "react"
import { Link } from "react-router-dom"
import { FormRow } from "@/components/FormLayout"
import { WhatsAppIcon } from "@/components/WhatsAppIcon"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useConnectionCheck } from "./useConnectionCheck"

type Channel = { name: string; detail: string; icon: ComponentType<SVGProps<SVGSVGElement>>; live: boolean; badge?: string; installLink?: boolean }

const channels: Channel[] = [
  { name: "Website chat", detail: "The chat widget on your website.", icon: MessageCircle, live: true, installLink: true },
  { name: "Email outbound", detail: "Run by a partner. Nothing to manage here yet.", icon: Mail, live: false, badge: "Not in dashboard" },
  { name: "WhatsApp", detail: "Chat with leads on WhatsApp.", icon: WhatsAppIcon, live: false },
  { name: "SMS", detail: "Text message follow up.", icon: MessageSquareText, live: false },
]

export function ChannelsSection() {
  const { account } = useAccount()
  const lastChat = useConnectionCheck().data
  return (
    <div className="max-w-[960px]">
      <FormRow title="Where visitors reach you" hint="The places your agent talks to people.">
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {channels.map(({ name, detail, icon: Icon, live, badge, installLink }) => (
            <Card key={name} className={cn("flex flex-col gap-2 p-4", live ? "sm:col-span-2" : "bg-surface text-muted")}>
              <div className="flex items-center gap-2">
                <Icon className="size-4" />
                <h3 className="type-subtitle">{name}</h3>
                <Badge variant={!live ? "outline" : account.paused ? "warning" : "success"} className="ml-auto gap-1.5">
                  {live && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
                  {!live ? (badge ?? "Coming soon") : account.paused ? "Paused" : "Active"}
                </Badge>
              </div>
              <p className="text-muted">{detail}</p>
              {installLink && lastChat !== undefined && <p className="text-[13px] text-muted">{lastChat ? `Last chat: ${formatDateTime(lastChat)}` : "No chats yet."}</p>}
              {installLink && (
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/settings/install">Install</Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <Link to="/settings/widget">Change how it looks</Link>
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      </FormRow>
    </div>
  )
}
