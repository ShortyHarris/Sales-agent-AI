import { Mail, MessageCircle, MessageSquare, Phone, type LucideIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { cn } from "@/lib/utils"

type Channel = { name: string; detail: string; icon: LucideIcon; live: boolean; installLink?: boolean }

const channels: Channel[] = [
  { name: "Website chat", detail: "The chat widget on your website.", icon: MessageCircle, live: true, installLink: true },
  { name: "Email outbound", detail: "Outbound email, via partner.", icon: Mail, live: true },
  { name: "WhatsApp", detail: "Chat with leads on WhatsApp.", icon: Phone, live: false },
  { name: "SMS", detail: "Text message follow up.", icon: MessageSquare, live: false },
]

export function ChannelsSection() {
  const { account } = useAccount()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {channels.map(({ name, detail, icon: Icon, live, installLink }) => (
        <Card key={name} aria-disabled={!live} className={cn("space-y-2 p-4", !live && "bg-surface text-muted")}>
          <div className="flex items-center gap-2">
            <Icon className="size-4" />
            <h2 className="font-semibold">{name}</h2>
            <Badge variant={live && !account.paused ? "solid" : "outline"} className="ml-auto">
              {!live ? "Coming soon" : account.paused ? "Paused" : "Active"}
            </Badge>
          </div>
          <p className="text-muted">{detail}</p>
          {installLink && (
            <Button asChild size="sm" variant="outline">
              <Link to="/settings/install">Install</Link>
            </Button>
          )}
        </Card>
      ))}
    </div>
  )
}
