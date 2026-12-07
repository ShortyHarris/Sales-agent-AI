// Step 5: the install code, now or later.
import { CopySnippet } from "@/components/CopySnippet"
import { Mail } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { useAccount } from "@/features/auth/AccountProvider"
import { installEmail, widgetSnippet } from "@/lib/widget"
import { Shell } from "./Shell"

type Props = { onStep: (step: number) => void; onDone: () => void }

export function LiveStep({ onStep, onDone }: Props) {
  const { account } = useAccount()
  const code = widgetSnippet(account.widget_key)
  const mail = installEmail(account.name, code)

  return (
    <Shell
      step={5}
      title="Add it to your website"
      subtitle="Paste this before the closing body tag on every page. The chat appears as soon as it is there."
      onBack={() => onStep(4)}
      onNext={onDone}
      nextLabel="Go to dashboard"
    >
      <CopySnippet code={code} />
      <Button asChild variant="outline">
        <a href={mail}>
          <Mail />
          Email it to my developer
        </a>
      </Button>
      <p className="rounded-xl bg-surface p-4 text-[13px] text-muted">
        No rush. This code is always in the dashboard under Settings, then Install. You can keep improving your agent there too: add knowledge, products and answers.
      </p>
    </Shell>
  )
}
