import { useEffect, useMemo, useState } from "react"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { useAccount } from "@/features/auth/AccountProvider"
import { supabase } from "@/lib/supabase"
import { useCreateDocuments, useInvalidateKnowledge } from "./hooks"
import { isBusy, type Doc } from "./model"

type Found = { url: string; title?: string }

const LOW_VALUE: [RegExp, string][] = [
  [/\/(blog|news|press|article|post)s?(\/|$)/i, "Blog or news pages rarely help close a sale"],
  [/\/(privacy|terms|legal|cookie|imprint|gdpr)/i, "Legal boilerplate"],
  [/\/(log-?in|sign-?in|sign-?up|register|forgot)(\/|$)/i, "Sign-in pages have nothing to learn"],
]
const lowValue = (url: string) => LOW_VALUE.find(([re]) => re.test(url))?.[1] ?? null
const hostOf = (url: string | null) => {
  try { return new URL(url ?? "").hostname.replace(/^www\./, "") } catch { return "your site" }
}

export function ReviewPagesDialog({ documentId, docs, onClose }: { documentId: string | null; docs: Doc[]; onClose: () => void }) {
  const { account } = useAccount()
  const parent = docs.find((d) => d.id === documentId) ?? null
  const create = useCreateDocuments()
  const refresh = useInvalidateKnowledge()
  const found = useMemo<Found[]>(() => {
    const d = (parent?.crawl_options as { discovered?: Found[] } | null)?.discovered
    return Array.isArray(d) ? d : []
  }, [parent?.crawl_options])
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [seeded, setSeeded] = useState<string | null>(null)

  const ready = parent?.status === "awaiting_review"
  // Tick everything except low-value pages, once per discovery.
  useEffect(() => {
    if (ready && seeded !== parent.id) {
      setPicked(new Set(found.filter((f) => !lowValue(f.url)).map((f) => f.url)))
      setSeeded(parent.id)
    }
  }, [ready, found, parent, seeded])

  const kids = docs.filter((d) => d.parent_id === documentId)
  const learned = kids.filter((k) => k.status === "indexed").length
  const reviewed = Boolean(parent) && !ready && kids.length > 0

  async function confirm() {
    if (!parent) return
    setBusy(true)
    setError(null)
    try {
      const chosen = found.filter((f) => picked.has(f.url))
      // The parent leaves awaiting_review first, so the pages are allowed to start learning.
      const { error: e } = await supabase
        .from("documents")
        .update({ status: "learning", crawl_options: { ...(parent.crawl_options as object), approved: chosen.length } })
        .eq("account_id", account.id)
        .eq("id", parent.id)
      if (e) throw new Error(e.message)
      await create.mutateAsync(
        chosen.map((f) => ({
          source_type: "url",
          title: f.title || new URL(f.url).pathname || f.url,
          source_url: f.url,
          parent_id: parent.id,
          product_id: parent.product_id,
          linkable: parent.linkable,
        })),
      )
      refresh()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog title="Review pages" description="Untick anything your agent does not need to learn." open={Boolean(documentId)} onOpenChange={(o) => !o && onClose()}>
      {!parent || (isBusy(parent) && !kids.length) ? (
        <div className="space-y-4 py-4 text-center">
          <div aria-hidden className="mx-auto size-8 rounded-full border-2 border-line border-t-ink motion-safe:animate-spin" />
          <div role="status" className="space-y-1">
            <p className="font-medium">Looking for pages on {parent ? hostOf(parent.source_url) : "your site"}…</p>
            <p className="text-[13px] text-muted">This can take up to a minute. You can close this and keep working. It opens again by itself when the pages are found.</p>
          </div>
          <Button variant="outline" onClick={onClose}>Keep working</Button>
        </div>
      ) : parent.status === "failed" ? (
        <FormError error={parent.error || "We couldn't find pages on that site."} />
      ) : reviewed ? (
        <div className="space-y-3">
          <p role="status" className="tabular-nums">{kids.length} found, {learned} learned</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface">
            <div className="h-full bg-accent transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${kids.length ? (learned / kids.length) * 100 : 0}%` }} />
          </div>
          <div className="flex justify-end"><Button onClick={onClose}>{learned === kids.length ? "Done" : "Close"}</Button></div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[13px] text-muted">
            <span className="tabular-nums">{picked.size} of {found.length} selected</span>
            <button type="button" className="underline hover:text-ink" onClick={() => setPicked(picked.size === found.length ? new Set() : new Set(found.map((f) => f.url)))}>
              {picked.size === found.length ? "Untick all" : "Tick all"}
            </button>
          </div>
          <ul className="max-h-[50vh] divide-y overflow-y-auto rounded-xl border">
            {found.map((f) => {
              const hint = lowValue(f.url)
              return (
                <li key={f.url}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 px-3 py-2 hover:bg-surface">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-[var(--accent)]"
                      checked={picked.has(f.url)}
                      onChange={(e) => setPicked((s) => { const n = new Set(s); if (e.target.checked) n.add(f.url); else n.delete(f.url); return n })}
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{f.title || new URL(f.url).pathname}</span>
                      <span className="block truncate text-xs text-muted">{f.url}</span>
                      {hint && <span className="text-xs text-warning">{hint}</span>}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
          <FormError error={error} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Later</Button>
            <Button disabled={busy || picked.size === 0} onClick={() => void confirm()}>
              {busy ? "Starting" : `Learn ${picked.size} page${picked.size === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}
