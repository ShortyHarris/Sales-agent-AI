import { UserPlus } from "lucide-react"
import { Note } from "@/components/FormBits"
import { FormRow } from "@/components/FormLayout"
import { EmptyState, QueryView } from "@/components/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useUser } from "@/features/auth/AuthProvider"
import { formatDate } from "@/lib/format"
import { useMembers } from "./useMembers"

export function TeamSection() {
  const user = useUser()
  const query = useMembers()
  return (
    <div className="max-w-[960px]">
      <FormRow
        title="Team"
        hint="Who can open this business."
        action={
          <Button size="sm" disabled>
            <UserPlus />
            Invite (coming soon)
          </Button>
        }
      >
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
                    <Badge>{m.role === "owner" ? "Owner" : "Member"}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Card>
        <Note>Only your own membership is visible for now.</Note>
      </FormRow>
    </div>
  )
}
