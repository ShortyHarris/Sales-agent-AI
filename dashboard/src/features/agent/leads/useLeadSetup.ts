import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"

export type Route = "talk_to_team" | "self_serve" | "not_a_fit"
export type Tier = "hot" | "warm" | "cold"

export type SettingsForm = {
  who_we_serve: string
  countries: string
  turn_away: string
  alert_emails: string[]
  alert_tiers: Tier[]
  daily_summary: boolean
}

export type SegmentForm = {
  id: string | null
  /** Id given to a type that is not saved yet. */
  draftId?: string
  name: string
  who: string
  good_when: string
  not_a_fit_when: string
  min_size: string
  size_unit: string
  route: Route
  exceptions: string
  /** One question per line. */
  questions: string
}

export type LeadSetup = { settings: SettingsForm; segments: SegmentForm[] }

const TIERS: Tier[] = ["hot", "warm", "cold"]
const ROUTES: Route[] = ["talk_to_team", "self_serve", "not_a_fit"]

export function useLeadSetup() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "lead-setup"),
    queryFn: async (): Promise<LeadSetup> => {
      const settings = unwrap(await supabase.from("lead_settings").select("*").eq("account_id", account.id).maybeSingle())
      const segments = unwrap(await supabase.from("lead_segments").select("*").eq("account_id", account.id).order("sort").order("created_at"))
      return {
        settings: {
          who_we_serve: settings?.who_we_serve ?? "",
          countries: settings?.countries ?? "",
          turn_away: settings?.turn_away ?? "",
          alert_emails: settings?.alert_emails ?? [],
          alert_tiers: (settings?.alert_tiers ?? ["hot"]).filter((t): t is Tier => TIERS.includes(t as Tier)),
          daily_summary: settings?.daily_summary ?? false,
        },
        segments: (segments ?? []).map((s) => ({
          id: s.id,
          name: s.name,
          who: s.who ?? "",
          good_when: s.good_when ?? "",
          not_a_fit_when: s.not_a_fit_when ?? "",
          min_size: s.min_size == null ? "" : String(s.min_size),
          size_unit: s.size_unit ?? "",
          route: ROUTES.includes(s.route as Route) ? (s.route as Route) : "talk_to_team",
          exceptions: s.exceptions ?? "",
          questions: s.questions.join("\n"),
        })),
      }
    },
  })
}

const orNull = (v: string) => v.trim() || null

export function useSaveLeadSetup(previousIds: string[]) {
  const { account } = useAccount()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ settings, segments }: LeadSetup) => {
      unwrap(
        await supabase
          .from("lead_settings")
          .upsert(
            {
              account_id: account.id,
              who_we_serve: orNull(settings.who_we_serve),
              countries: orNull(settings.countries),
              turn_away: orNull(settings.turn_away),
              alert_emails: settings.alert_emails,
              alert_tiers: settings.alert_tiers,
              daily_summary: settings.daily_summary,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "account_id" },
          )
          .select("account_id")
          .single(),
      )
      const keep = new Set(segments.flatMap((s) => (s.id ? [s.id] : [])))
      const removed = previousIds.filter((id) => !keep.has(id))
      if (removed.length) unwrap(await supabase.from("lead_segments").delete().eq("account_id", account.id).in("id", removed).select("id"))
      for (const [index, s] of segments.entries()) {
        const size = Number.parseInt(s.min_size, 10)
        const row = {
          account_id: account.id,
          name: s.name.trim(),
          who: orNull(s.who),
          good_when: orNull(s.good_when),
          not_a_fit_when: orNull(s.not_a_fit_when),
          min_size: Number.isFinite(size) && size >= 0 ? size : null,
          size_unit: orNull(s.size_unit),
          route: s.route,
          exceptions: orNull(s.exceptions),
          questions: s.questions.split("\n").map((q) => q.trim()).filter(Boolean),
          sort: index,
        }
        if (s.id) unwrap(await supabase.from("lead_segments").update(row).eq("account_id", account.id).eq("id", s.id).select("id").single())
        else unwrap(await supabase.from("lead_segments").upsert({ ...row, id: s.draftId }, { onConflict: "id" }).select("id").single())
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: accountKey(account.id, "lead-setup") }),
  })
}
