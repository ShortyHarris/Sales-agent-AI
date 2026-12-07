// Website crawling, shared by Knowledge and onboarding.
import { supabase } from "@/lib/supabase"
import type { NewDoc } from "./hooks"
import type { Doc } from "./model"

export type Found = { url: string; title?: string }

export const DEFAULT_EXCLUDES = ["/blog*", "/news*", "/admin*", "/login*", "/cart*", "/account*"]

const LOW_VALUE: [RegExp, string][] = [
  [/\/(blog|news|press|article|post)s?(\/|$)/i, "Blog or news pages rarely help close a sale"],
  [/\/(privacy|terms|legal|cookie|imprint|gdpr)/i, "Legal boilerplate"],
  [/\/(log-?in|sign-?in|sign-?up|register|forgot)(\/|$)/i, "Sign-in pages have nothing to learn"],
]
export const lowValue = (url: string) => LOW_VALUE.find(([re]) => re.test(url))?.[1] ?? null

export function discoveredPages(doc: Doc | null | undefined): Found[] {
  const list = (doc?.crawl_options as { discovered?: Found[] } | null | undefined)?.discovered
  return Array.isArray(list) ? list : []
}

/** Starts learning the chosen pages of a website whose pages have been found. */
export async function approvePages(accountId: string, parent: Doc, chosen: Found[], create: (docs: NewDoc[]) => Promise<unknown>) {
  // The parent leaves awaiting_review first, so the pages are allowed to start learning.
  const { error } = await supabase
    .from("documents")
    .update({ status: "learning", crawl_options: { ...(parent.crawl_options as object), approved: chosen.length } })
    .eq("account_id", accountId)
    .eq("id", parent.id)
  if (error) throw new Error(error.message)
  await create(
    chosen.map((f) => ({
      source_type: "url",
      title: f.title || new URL(f.url).pathname || f.url,
      source_url: f.url,
      parent_id: parent.id,
      product_id: parent.product_id,
      linkable: parent.linkable,
    })),
  )
}
