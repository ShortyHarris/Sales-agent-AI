import type { Json } from "@/types/db"

export type Score = "hot" | "warm" | "cold"

export type LeadPayload = {
  name?: string
  email?: string
  phone?: string
  preferred?: string
  note?: string
  score?: Score
  needs?: string
  location?: string
  timeline?: string
  wantsRep: boolean
}

export function parseLead(payload: Json): LeadPayload {
  const o = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {}
  const text = (key: string) => {
    const v = o[key]
    return typeof v === "string" && v ? v : undefined
  }
  const score = text("score")
  return {
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    preferred: text("preferred"),
    note: text("note"),
    score: score === "hot" || score === "warm" || score === "cold" ? score : undefined,
    needs: text("needs"),
    location: text("location"),
    timeline: text("timeline"),
    wantsRep: o["wants_rep"] === true,
  }
}

/**
 * The score to show. The scorer reads the whole conversation, so its tier wins over the guess the
 * chat agent made when it saved the contact.
 */
export function leadScore(tier: string | null | undefined, guess?: Score): Score | undefined {
  return tier === "hot" || tier === "warm" || tier === "cold" ? tier : guess
}

export const CONTACT_LABELS: Record<string, string> = { call: "Phone call", whatsapp: "WhatsApp", email: "Email" }

/** The newest lead approval of a thread, preferring one that is still pending. */
export function currentLead<T extends { kind: string; status: string; created_at: string }>(approvals: T[]) {
  const leads = approvals.filter((a) => a.kind === "lead").sort((a, b) => b.created_at.localeCompare(a.created_at))
  return leads.find((a) => a.status === "pending") ?? leads[0]
}
