import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import type { TablesUpdate } from "@/types/db"

export const MAX_ACTIVE_PRODUCTS = 4
export const MAX_FAQS = 8

export type Faq = { q: string; a: string }

// faqs is stored as jsonb, so anything could be in there. Keep only well-formed pairs.
export function readFaqs(value: unknown): Faq[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const { q, a } = (item ?? {}) as { q?: unknown; a?: unknown }
    return typeof q === "string" && typeof a === "string" ? [{ q, a }] : []
  })
}

export const MAX_SELLING_POINTS = 3
export const MAX_OBJECTIONS = 4

export type Objection = { objection: string; answer: string }

/** Sales notes the chat agent uses, in its own words, when it recommends this product. */
export type Playbook = {
  who_for: string
  not_for: string
  selling_points: string[]
  objections: Objection[]
  push: string
}

export const emptyPlaybook = (): Playbook => ({ who_for: "", not_for: "", selling_points: [], objections: [], push: "" })

// playbook is stored as jsonb and may also be filled from the website, so read it defensively.
export function readPlaybook(value: unknown): Playbook {
  const v = (value ?? {}) as Record<string, unknown>
  const text = (x: unknown) => (typeof x === "string" ? x : "")
  return {
    who_for: text(v.who_for),
    not_for: text(v.not_for),
    selling_points: Array.isArray(v.selling_points) ? v.selling_points.filter((x): x is string => typeof x === "string") : [],
    objections: Array.isArray(v.objections)
      ? v.objections.flatMap((o) => {
          const { objection, answer } = (o ?? {}) as { objection?: unknown; answer?: unknown }
          return typeof objection === "string" && typeof answer === "string" ? [{ objection, answer }] : []
        })
      : [],
    push: text(v.push),
  }
}

/** Trims the notes and drops empty lines, so a blank form saves as {}. */
export function cleanPlaybook(p: Playbook): Partial<Playbook> {
  const out: Partial<Playbook> = {}
  const who = p.who_for.trim()
  const not = p.not_for.trim()
  const push = p.push.trim()
  const points = p.selling_points.map((s) => s.trim()).filter(Boolean).slice(0, MAX_SELLING_POINTS)
  const objections = p.objections
    .map((o) => ({ objection: o.objection.trim(), answer: o.answer.trim() }))
    .filter((o) => o.objection && o.answer)
    .slice(0, MAX_OBJECTIONS)
  if (who) out.who_for = who
  if (not) out.not_for = not
  if (points.length) out.selling_points = points
  if (objections.length) out.objections = objections
  if (push) out.push = push
  return out
}

export type ProductInput = {
  name: string
  description: string | null
  price_text: string | null
  checkout_url: string | null
  next_step: string | null
  audience: string | null
  product_url: string | null
  availability: string
  faqs: Faq[]
  playbook: Partial<Playbook>
  active: boolean
}

export function useProducts() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "products"),
    queryFn: async () => unwrap(await supabase.from("products").select("*").eq("account_id", account.id).order("created_at")) ?? [],
  })
}

function useProductMutation<T>(run: (accountId: string, input: T) => Promise<void>) {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: T) => run(account.id, input),
    onSuccess: () => client.invalidateQueries({ queryKey: accountKey(account.id, "products") }),
  })
}

/** Returns the product id, so a new product can be linked to what was learned for it. */
export function useSaveProduct() {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: { id: string | null; values: ProductInput }): Promise<string> => {
      const result = id
        ? await supabase.from("products").update(values).eq("account_id", account.id).eq("id", id).select("id").single()
        : await supabase.from("products").insert({ ...values, account_id: account.id }).select("id").single()
      return unwrap(result)?.id ?? id ?? ""
    },
    onSuccess: () => client.invalidateQueries({ queryKey: accountKey(account.id, "products") }),
  })
}

export const useUpdateProduct = () =>
  useProductMutation(async (accountId, { id, changes }: { id: string; changes: TablesUpdate<"products"> }) => {
    unwrap(await supabase.from("products").update(changes).eq("account_id", accountId).eq("id", id).select("id").single())
  })

export const useDeleteProduct = () =>
  useProductMutation(async (accountId, id: string) => {
    unwrap(await supabase.from("products").delete().eq("account_id", accountId).eq("id", id).select("id").single())
  })

export type ImportedProduct = {
  name: string
  description: string
  price_text: string
  audience: string
  product_url: string
  checkout_url: string
  availability: string
}

/** Adds many products at once. The first ones fill the free active slots; the rest start switched off. */
export function useImportProducts() {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ items, room }: { items: ImportedProduct[]; room: number }) => {
      const rows = items.map((p, i) => ({
        account_id: account.id,
        name: p.name.trim(),
        description: p.description.trim() || null,
        price_text: p.price_text.trim() || null,
        audience: p.audience.trim() || null,
        product_url: p.product_url.trim() || null,
        checkout_url: p.checkout_url.trim() || null,
        availability: p.availability,
        active: i < room,
      }))
      unwrap(await supabase.from("products").insert(rows).select("id"))
    },
    onSuccess: () => client.invalidateQueries({ queryKey: accountKey(account.id, "products") }),
  })
}
