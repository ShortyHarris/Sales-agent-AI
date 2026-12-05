import { CopySnippet } from "@/components/CopySnippet"
import { Card, CardHeader } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAccount } from "@/features/auth/AccountProvider"
import { widgetSnippet } from "@/lib/widget"
import { ConnectionCheck } from "./ConnectionCheck"

const platforms = [
  { id: "html", label: "HTML", steps: ["Copy the snippet.", "Paste it before the closing </body> tag on every page.", "Publish your site."] },
  {
    id: "wordpress",
    label: "WordPress",
    steps: ["Copy the snippet.", "Open a header and footer code plugin, or your theme's footer settings.", "Paste it into the footer and save."],
  },
  {
    id: "gtm",
    label: "Tag Manager",
    steps: ["Copy the snippet.", "In Google Tag Manager, add a Custom HTML tag and paste it.", "Trigger it on All Pages, then publish the container."],
  },
]

const code = "rounded bg-surface px-1 py-0.5 text-xs"

export function InstallSection() {
  const { account } = useAccount()
  const snippet = widgetSnippet(account.widget_key)
  return (
    <div className="max-w-2xl space-y-4">
      <Card>
        <CardHeader title="Install" />
        <div className="p-4">
          <Tabs defaultValue="html">
            <TabsList>
              {platforms.map((p) => (
                <TabsTrigger key={p.id} value={p.id}>
                  {p.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {platforms.map((p) => (
              <TabsContent key={p.id} value={p.id} className="space-y-3">
                <CopySnippet code={snippet} />
                <ol className="list-decimal space-y-1 pl-5">
                  {p.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </Card>
      <Card>
        <CardHeader title="Check connection" />
        <div className="p-4">
          <ConnectionCheck />
        </div>
      </Card>
      <Card>
        <CardHeader title="Control where it shows" />
        <ul className="list-disc space-y-2 py-4 pl-9 pr-4">
          <li>
            Hide it on one page: add <code className={code}>{'<meta name="sa-widget" content="off">'}</code> to that page.
          </li>
          <li>
            Hide or show it from your own code: <code className={code}>window.SalesAgent.hide()</code> and{" "}
            <code className={code}>window.SalesAgent.show()</code>.
          </li>
          <li>
            Delay the page bubble: add <code className={code}>data-delay="4"</code> to the script tag (seconds).
          </li>
        </ul>
      </Card>
    </div>
  )
}
