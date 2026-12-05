import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/db"

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && anonKey)

// Placeholders keep the import from throwing; main.tsx shows a setup screen when unconfigured.
export const supabase = createClient<Database>(url || "http://localhost:54321", anonKey || "missing")
