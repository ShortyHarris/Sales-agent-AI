import { FileText, Link2 } from "lucide-react"
import { CopySnippet } from "@/components/CopySnippet"
import { Disclosure } from "@/components/Disclosure"
import { Badge } from "@/components/ui/badge"
import { formatDate, isHttpUrl } from "@/lib/format"
import type { Tables } from "@/types/db"
import { readDraft } from "./drafts"

const STATUS = {
  pending: { variant: "outline", label: "Pending" },
  indexed: { variant: "solid", label: "Indexed" },
  failed: { variant: "danger", label: "Failed" },
} as const

const isStatus = (s: string): s is keyof typeof STATUS => s in STATUS

export function DocumentRow({ document }: { document: Tables<"documents"> }) {
  const status = STATUS[isStatus(document.status) ? document.status : "pending"]
  const draft = readDraft(document.id)
  const url = document.source_url
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-muted">
          {url ? <Link2 className="size-4" /> : <FileText className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words font-medium">{document.title}</p>
          <p className="truncate text-xs text-muted">
            {formatDate(document.created_at)}
            {url && isHttpUrl(url) && (
              <>
                {" · "}
                <a href={url} target="_blank" rel="noreferrer noopener" className="underline">
                  {url}
                </a>
              </>
            )}
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>
      {draft && (
        <Disclosure label="Text kept in this browser" className="ml-12 mt-1">
          <CopySnippet code={draft} />
        </Disclosure>
      )}
    </li>
  )
}
