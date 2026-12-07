import { FormError } from "@/components/FormBits"
import { CheckCircle2, CircleDashed } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useAccount } from "@/features/auth/AccountProvider"
import { formatDateTime } from "@/lib/format"
import { useConnectionCheck } from "./useConnectionCheck"

export function ConnectionCheck() {
  const { account } = useAccount()
  const check = useConnectionCheck()
  const Icon = check.data ? CheckCircle2 : CircleDashed
  return (
    <>
      <Card className="flex items-start gap-3 p-4">
        <Icon aria-hidden className={check.data ? "size-5 shrink-0 text-emerald-600" : "size-5 shrink-0 text-muted"} />
        <div role="status" className="min-w-0 flex-1">
          <p className="font-medium">{check.data ? `Last website chat: ${formatDateTime(check.data)}` : check.data === null ? "No chats yet" : "Checking"}</p>
          <p className="text-[13px] text-muted">
            {check.data
              ? "Chats you start on the Test page count too, so open your own website to be sure."
              : "Open your website, send a message in the chat, then check again."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="min-w-28" disabled={check.isFetching} onClick={() => void check.refetch()}>
              {check.isFetching ? "Checking" : "Check again"}
            </Button>
            {account.website_url && (
              <Button asChild size="sm" variant="ghost">
                <a href={account.website_url} target="_blank" rel="noreferrer">
                  Open my website
                </a>
              </Button>
            )}
          </div>
        </div>
      </Card>
      <FormError error={check.error} />
    </>
  )
}
