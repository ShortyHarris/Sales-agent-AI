import { supabase } from "@/lib/supabase"

const BASE = "https://agent.shortyharris.com/webhook"

/** Calls an n8n webhook as the signed-in user. The workflow checks the token and the account membership. */
export async function callAgent<T>(path: string, body: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error("Please sign in again.")
  const res = await fetch(`${BASE}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(res.status === 404 ? "Preview is not switched on yet." : "Your agent could not answer right now. Try again.")
  return (await res.json()) as T
}

export type PreviewAnswer = { answer: string; sources: { document_id: string; title: string }[] }
export type ExamResult = { score: number; results: { id: string; result: "pass" | "fail"; answer: string }[] }

export const previewAsk = (accountId: string, question: string, productId: string | null) =>
  callAgent<PreviewAnswer>("kb-preview", { account_id: accountId, question, product_id: productId })

export const runExam = (accountId: string) => callAgent<ExamResult>("kb-exam", { account_id: accountId })
