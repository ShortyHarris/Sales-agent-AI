import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import type { TablesUpdate } from "@/types/db"

export const MAX_ACTIVE_PRODUCTS = 4

export type ProductInput = {
  name: string
  description: string | null
  price_text: string | null
  checkout_url: string | null
  next_step: string | null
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

export const useSaveProduct = () =>
  useProductMutation(async (accountId, { id, values }: { id: string | null; values: ProductInput }) => {
    const result = id
      ? await supabase.from("products").update(values).eq("account_id", accountId).eq("id", id).select("id").single()
      : await supabase.from("products").insert({ ...values, account_id: accountId }).select("id").single()
    unwrap(result)
  })

export const useUpdateProduct = () =>
  useProductMutation(async (accountId, { id, changes }: { id: string; changes: TablesUpdate<"products"> }) => {
    unwrap(await supabase.from("products").update(changes).eq("account_id", accountId).eq("id", id).select("id").single())
  })

export const useDeleteProduct = () =>
  useProductMutation(async (accountId, id: string) => {
    unwrap(await supabase.from("products").delete().eq("account_id", accountId).eq("id", id).select("id").single())
  })
