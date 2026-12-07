import { CopySnippet } from "@/components/CopySnippet"
import { Disclosure } from "@/components/Disclosure"
import { Note } from "@/components/FormBits"
import { FormRow } from "@/components/FormLayout"
import { Mail } from "@/components/icons"
import { Html5Icon, NextIcon, ReactIcon, TagManagerIcon, WordPressIcon } from "@/components/PlatformIcons"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAccount } from "@/features/auth/AccountProvider"
import { installEmail, nextSnippet, reactSnippet, widgetSnippet } from "@/lib/widget"
import { ConnectionCheck } from "./ConnectionCheck"

const platforms = [
  { id: "html", label: "HTML", Icon: Html5Icon, code: widgetSnippet, steps: ["Copy the snippet.", "Paste it before the closing </body> tag on every page.", "Publish your site."] },
  {
    id: "wordpress",
    label: "WordPress",
    Icon: WordPressIcon,
    code: widgetSnippet,
    steps: ["Copy the snippet.", "Open a header and footer code plugin, or your theme's footer settings.", "Paste it into the footer and save."],
  },
  {
    id: "gtm",
    label: "Tag Manager",
    Icon: TagManagerIcon,
    code: widgetSnippet,
    steps: ["Copy the snippet.", "In Google Tag Manager, add a Custom HTML tag and paste it.", "Trigger it on All Pages, then publish the container."],
  },
  {
    id: "react",
    label: "React",
    Icon: ReactIcon,
    code: reactSnippet,
    steps: [
      "Open your top component, usually src/App.jsx or App.tsx.",
      "Add the import and the useEffect block, and keep the rest of your app as it is.",
      "Deploy your app. You add this once, not on every page.",
    ],
  },
  {
    id: "next",
    label: "Next.js",
    Icon: NextIcon,
    code: nextSnippet,
    steps: [
      "Open your root layout, app/layout.tsx or layout.js.",
      "Add the import and the Script line, and keep the rest of your layout as it is.",
      "Deploy your app. With the Pages Router, put the Script line in pages/_app instead.",
    ],
  },
]

const code = "rounded bg-surface px-1 py-0.5 text-xs"

export function InstallSection() {
  const { account } = useAccount()
  const snippet = widgetSnippet(account.widget_key)
  return (
    <div className="max-w-[960px] divide-y">
      <FormRow title="Install" hint="Add the chat to your website.">
        {account.paused && <Note>Your agent is paused, so the chat will not appear even when the code is in place.</Note>}
        <Button asChild variant="outline">
          <a href={installEmail(account.name, snippet)}>
            <Mail />
            Email it to my developer
          </a>
        </Button>
        <Tabs defaultValue="html">
          <TabsList>
            {platforms.map((p) => (
              <TabsTrigger key={p.id} value={p.id} className="flex shrink-0 items-center gap-1.5">
                <p.Icon className="size-4" />
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {platforms.map((p) => (
            <TabsContent key={p.id} value={p.id} className="space-y-3">
              <CopySnippet code={p.code(account.widget_key)} />
              <ol className="list-decimal space-y-1 pl-5">
                {p.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </TabsContent>
          ))}
        </Tabs>
      </FormRow>
      <FormRow title="Is it working?" hint="See whether chats are arriving.">
        <ConnectionCheck />
      </FormRow>
      <FormRow title="Chat not showing?">
        <ul className="list-disc space-y-1 pl-5">
          <li>Check your site has been published since you added the code.</li>
          <li>Check the page is not hidden under Widget, then page rules.</li>
          <li>Clear your site's cache, then reload the page.</li>
        </ul>
        <Disclosure label="Options for developers" className="text-sm">
        <ul className="list-disc space-y-2 pl-5 pt-2">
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
        </Disclosure>
      </FormRow>
    </div>
  )
}
