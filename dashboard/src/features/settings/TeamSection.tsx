import { Link } from "react-router-dom"
import { FormRow } from "@/components/FormLayout"
import { EmptyState, QueryView } from "@/components/states"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { useUser } from "@/features/auth/AuthProvider"
import { formatDate } from "@/lib/format"
import { useMembers } from "./useMembers"

export function TeamSection() {
  const user = useUser()
  const query = useMembers()
  return (
    <div className="max-w-[960px]">
      <FormRow title="Who can sign in" hint="Inviting teammates is not available yet.">
        <Card>
          <QueryView
            query={query}
            rows={2}
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState title="No members found" hint="Pick another business in the sidebar." />}
          >
            {(members) => (
              <ul className="divide-y">
                {members.map((m) => (
                  <li key={m.user_id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{m.user_id === user.id ? `${user.email} (you)` : `Member ${m.user_id.slice(0, 8)}`}</p>
                      <p className="text-xs text-muted">Joined {formatDate(m.created_at)}</p>
                    </div>
                    <Badge variant={m.role === "owner" ? "info" : "default"}>{m.role === "owner" ? "Owner" : "Member"}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Card>
        <p className="text-[13px] text-muted">
          Want a teammate told about new leads? Add their address under{" "}
          <Link to="/agent/leads" className="font-medium text-brand underline-offset-4 hover:underline">
            Leads, then Alerts
          </Link>
          . Emails start once sending is connected.
        </p>
      </FormRow>
    </div>
  )
}
