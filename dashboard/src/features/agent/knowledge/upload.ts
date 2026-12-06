import { supabase } from "@/lib/supabase"

export const MAX_FILES = 10
export const MAX_BYTES = 20 * 1024 * 1024

const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
}
export const ACCEPT = ".pdf,.docx,.txt,.md,.csv"

const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? ""
export const mimeOf = (file: File) => EXT_MIME[ext(file.name)] ?? file.type

/** Returns a plain-language problem, or null when the file is fine. */
export function validateFile(file: File): string | null {
  if (!EXT_MIME[ext(file.name)]) return "This file type is not supported. Use PDF, DOCX, TXT, MD or CSV."
  if (file.size === 0) return "This file is empty."
  if (file.size > MAX_BYTES) return "This file is over 20 MB."
  return null
}

export const formatBytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

/** DOCX text is read in the browser so the server never has to parse it. */
async function docxText(file: File): Promise<string> {
  const mammoth = await import("mammoth")
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return value.trim()
}

const safeName = (name: string) => name.replace(/[^\w.\- ]+/g, "_")

export type FileJob = { file: File; productId: string | null }

/**
 * Upload flow: insert the row as "reading" (so the trigger does not fire yet), upload the file,
 * then set the path and status "pending", which is what starts learning.
 */
export async function uploadKnowledgeFile(accountId: string, { file, productId }: FileJob): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  let content: string | null = null
  if (ext(file.name) === "docx") {
    content = await docxText(file)
    if (!content) throw new Error("No readable text found in this document.")
  }
  const { data: doc, error } = await supabase
    .from("documents")
    .insert({
      account_id: accountId,
      product_id: productId,
      title: file.name,
      source_type: "file",
      status: "reading",
      mime: mimeOf(file),
      byte_size: file.size,
      content,
      created_by: auth.user?.id ?? null,
    })
    .select("id")
    .single()
  if (error || !doc) throw new Error("Upload failed, please try again")

  const path = `${accountId}/${doc.id}/${safeName(file.name)}`
  const up = await supabase.storage.from("knowledge").upload(path, file, { contentType: mimeOf(file), upsert: false })
  if (up.error) {
    await supabase.from("documents").update({ status: "failed", error: "Upload failed, please try again" }).eq("id", doc.id)
    throw new Error("Upload failed, please try again")
  }
  const done = await supabase.from("documents").update({ storage_path: path, status: "pending" }).eq("id", doc.id)
  if (done.error) throw new Error("Upload failed, please try again")
}
