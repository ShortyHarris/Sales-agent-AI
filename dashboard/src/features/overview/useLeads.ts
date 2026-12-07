import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

export function useLeads() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "leads", "pending"),
    queryFn: async () =>
      unwrap(
        await supabase
          .from("approvals")
          .select("id, thread_id, payload, created_at, threads(contact_name, contact_email, contact_phone, preferred_contact, thread_scores(tier))")
          .eq("account_id", account.id)
          .eq("kind", "lead")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(5),
      ) ?? [],
  })
}

/** Conversations the agent flagged that the owner has not looked at yet. */
export function useLeadAlerts() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "lead-alerts"),
    refetchInterval: 30_000,
    queryFn: async () =>
      unwrap(
        await supabase
          .from("lead_alerts")
          .select("id, tier, created_at, thread_id, threads(contact_name, contact_email, contact_phone, preferred_contact, thread_scores(tier, reason))")
          .eq("account_id", account.id)
          .is("seen_at", null)
          .order("created_at", { ascending: false })
          .limit(10),
      ) ?? [],
  })
}

export function useMarkAlertsSeen() {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      unwrap(await supabase.from("lead_alerts").update({ seen_at: new Date().toISOString() }).eq("account_id", account.id).is("seen_at", null).select("id"))
    },
    onSettled: () => client.invalidateQueries({ queryKey: accountKey(account.id, "lead-alerts") }),
  })
}
