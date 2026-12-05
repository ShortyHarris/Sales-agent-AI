import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { saveDraft } from "./drafts"

export function useDocuments() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "documents"),
    queryFn: async () =>
      unwrap(await supabase.from("documents").select("*").eq("account_id", account.id).order("created_at", { ascending: false })) ?? [],
  })
}

export type NewDocument = { title: string; sourceUrl: string | null; content: string | null }

export function useAddDocument() {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ title, sourceUrl, content }: NewDocument) => {
      const row = unwrap(
        await supabase
          .from("documents")
          .insert({ account_id: account.id, title, source_url: sourceUrl, status: "pending" })
          .select("id")
          .single(),
      )
      if (row && content) saveDraft(row.id, content)
    },
    onSettled: () => client.invalidateQueries({ queryKey: accountKey(account.id, "documents") }),
  })
}
