import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { useUser } from "@/features/auth/AuthProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

function useInvalidateAccount() {
  const { account } = useAccount()
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: accountKey(account.id) })
}

export function useMarkLeadDone() {
  const { account } = useAccount()
  const user = useUser()
  const invalidate = useInvalidateAccount()
  return useMutation({
    mutationFn: async (approvalId: string) => {
      unwrap(
        await supabase
          .from("approvals")
          .update({ status: "approved", decided_at: new Date().toISOString(), decided_by: user.id })
          .eq("account_id", account.id)
          .eq("id", approvalId)
          .eq("status", "pending")
          .select("id")
          .single(),
      )
    },
    onSettled: invalidate,
  })
}

export function useSetThreadStatus() {
  const { account } = useAccount()
  const invalidate = useInvalidateAccount()
  return useMutation({
    mutationFn: async ({ threadId, status }: { threadId: string; status: "open" | "closed" }) => {
      unwrap(await supabase.from("threads").update({ status }).eq("account_id", account.id).eq("id", threadId).select("id").single())
    },
    onSettled: invalidate,
  })
}

export function useLabelLead() {
  const { account } = useAccount()
  const invalidate = useInvalidateAccount()
  return useMutation({
    mutationFn: async ({ threadId, label }: { threadId: string; label: "good" | "waste" | null }) => {
      unwrap(
        await supabase
          .from("thread_scores")
          .update({ owner_label: label, owner_label_at: label ? new Date().toISOString() : null })
          .eq("account_id", account.id)
          .eq("thread_id", threadId)
          .select("thread_id")
          .single(),
      )
    },
    onSettled: invalidate,
  })
}
