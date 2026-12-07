// Reads the business website in the background while the owner answers the other questions.
import { useEffect, useRef, useState } from "react"
import { approvePages, DEFAULT_EXCLUDES, discoveredPages, lowValue } from "@/features/agent/knowledge/crawl"
import { useCreateDocuments, useDocs, useInvalidateKnowledge } from "@/features/agent/knowledge/hooks"
import { isBusy, isWebsite } from "@/features/agent/knowledge/model"
import { useAccount } from "@/features/auth/AccountProvider"
import { errorMessage } from "@/lib/format"

const MAX_PAGES = 20

const hostOf = (url: string | null) => {
  try {
    return new URL(url ?? "").hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}

export type SiteReading = {
  host: string
  phase: "none" | "finding" | "reading" | "done" | "failed"
  learned: number
  total: number
  /** Ids of everything learned so far, for finding products. */
  ids: string[]
  error: string | null
}

export function useSiteReading(): SiteReading {
  const { account } = useAccount()
  const docs = useDocs()
  const { mutateAsync: create } = useCreateDocuments()
  const refresh = useInvalidateKnowledge()
  const [error, setError] = useState<string | null>(null)
  const started = useRef(new Set<string>())
  const approved = useRef(new Set<string>())

  const host = hostOf(account.website_url)
  const site = docs.data?.find((d) => !d.parent_id && isWebsite(d) && hostOf(d.source_url) === host)
  const loaded = docs.data !== undefined

  useEffect(() => {
    const url = account.website_url
    if (!loaded || !url || !host || site || started.current.has(host)) return
    started.current.add(host)
    setError(null)
    create([
      {
        source_type: "crawl",
        source_url: url,
        title: host,
        linkable: true,
        refresh_interval: "weekly",
        crawl_options: { mode: "crawl", max_pages: MAX_PAGES, include: [], exclude: DEFAULT_EXCLUDES },
      },
    ]).catch((e) => setError(errorMessage(e)))
  }, [loaded, host, site, account.website_url, create])

  // Onboarding picks the pages itself; the owner can add or remove sources later in Knowledge.
  useEffect(() => {
    if (!site || site.status !== "awaiting_review" || approved.current.has(site.id)) return
    approved.current.add(site.id)
    const pages = discoveredPages(site)
      .filter((p) => !lowValue(p.url))
      .slice(0, MAX_PAGES)
    if (!pages.length) return setError("We could not find pages to read on that website.")
    approvePages(account.id, site, pages, create)
      .then(refresh)
      .catch((e) => setError(errorMessage(e)))
  }, [site, account.id, create, refresh])

  const kids = docs.data?.filter((d) => site && d.parent_id === site.id) ?? []
  const learned = kids.filter((k) => k.status === "indexed").length
  const ids = [...(site ? [site] : []), ...kids].filter((d) => d.status === "indexed").map((d) => d.id)
  const problem = error ?? (site?.status === "failed" ? site.error || "We could not read that website." : null)

  const phase = problem
    ? "failed"
    : !host
      ? "none"
      : !site || (!kids.length && (isBusy(site) || site.status === "awaiting_review"))
        ? "finding"
        : kids.some(isBusy)
          ? "reading"
          : ids.length
            ? "done"
            : "failed"

  return { host, phase, learned, total: kids.length, ids, error: problem }
}
