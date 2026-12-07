import { Mail, MessageCircle, MessageSquareText } from "@/components/icons"
import type { ComponentType, SVGProps } from "react"
import { Link } from "react-router-dom"
import { FormRow } from "@/components/FormLayout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useConnectionCheck } from "./useConnectionCheck"

type Channel = { name: string; detail: string; icon: ComponentType<SVGProps<SVGSVGElement>>; live: boolean; badge?: string; installLink?: boolean }

function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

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
