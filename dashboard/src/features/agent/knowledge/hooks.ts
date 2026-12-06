import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { accountKey, unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import type { TablesInsert, TablesUpdate } from "@/types/db"
import { isBusy, type Doc, type ExamQuestion, type Gap } from "./model"

/* ---------- queries ---------- */

export function useDocs() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "documents"),
    queryFn: async (): Promise<Doc[]> =>
      unwrap(await supabase.from("documents").select("*").eq("account_id", account.id).order("created_at", { ascending: false })) ?? [],
    // Live updates do the work; this only covers a dropped connection while something is being learned.
    refetchInterval: (q) => (q.state.data?.some(isBusy) ? 8000 : false),
  })
}

export function useActivity() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "kb-activity"),
    queryFn: async () =>
      unwrap(await supabase.from("kb_activity").select("*").eq("account_id", account.id).order("created_at", { ascending: false }).limit(8)) ?? [],
  })
}

/** Every suggestion, any status. Callers filter. */
export function useAllGaps() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "gaps", "all"),
    queryFn: async (): Promise<Gap[]> =>
      unwrap(await supabase.from("kb_gaps").select("*").eq("account_id", account.id).order("times_asked", { ascending: false }).order("last_asked_at", { ascending: false }).limit(300)) ?? [],
  })
}

export function useExamQuestions() {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "kb-exam"),
    queryFn: async (): Promise<ExamQuestion[]> =>
      unwrap(await supabase.from("kb_exam_questions").select("*").eq("account_id", account.id).order("created_at")) ?? [],
  })
}

export function useChunks(documentId: string | null) {
  const { account } = useAccount()
  return useQuery({
    queryKey: accountKey(account.id, "kb-chunks", documentId),
    enabled: Boolean(documentId),
    queryFn: async () => {
      // Parent websites show the pages learned from them.
      const ids = [documentId!]
      const kids = unwrap(await supabase.from("documents").select("id").eq("account_id", account.id).eq("parent_id", documentId!)) ?? []
      ids.push(...kids.map((k) => k.id))
      return (
        unwrap(
          await supabase
            .from("kb_chunks")
            .select("id, document_id, chunk_index, content")
            .eq("account_id", account.id)
            .in("document_id", ids)
            .order("chunk_index")
            .limit(300),
        ) ?? []
      )
    },
  })
}

/* ---------- document writes ---------- */

export type NewDoc = Omit<TablesInsert<"documents">, "account_id" | "created_by">

export function useInvalidateKnowledge() {
  const { account } = useAccount()
  const client = useQueryClient()
  return () => {
    for (const k of ["documents", "gaps", "kb-activity", "kb-exam"]) void client.invalidateQueries({ queryKey: accountKey(account.id, k) })
  }
}

export function useCreateDocuments() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async (docs: NewDoc[]): Promise<{ id: string }[]> => {
      const { data: auth } = await supabase.auth.getUser()
      const rows = docs.map((d) => ({ status: "pending", ...d, account_id: account.id, created_by: auth.user?.id ?? null }))
      return unwrap(await supabase.from("documents").insert(rows).select("id")) ?? []
    },
    onSettled: refresh,
  })
}

export function useUpdateDocument() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: TablesUpdate<"documents"> }) => {
      unwrap(await supabase.from("documents").update(changes).eq("account_id", account.id).eq("id", id).select("id").single())
    },
    onSettled: refresh,
  })
}

/** Moves documents (and their pages and learned facts) to another product, or the whole business. */
export function useChangeProduct() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async ({ ids, productId }: { ids: string[]; productId: string | null }) => {
      const kids = unwrap(await supabase.from("documents").select("id").eq("account_id", account.id).in("parent_id", ids)) ?? []
      const all = [...ids, ...kids.map((k) => k.id)]
      unwrap(await supabase.from("documents").update({ product_id: productId }).eq("account_id", account.id).in("id", all).select("id"))
      unwrap(await supabase.from("kb_chunks").update({ product_id: productId }).eq("account_id", account.id).in("document_id", all).select("id"))
    },
    onSettled: refresh,
  })
}

/** Re-learn: setting the status to pending is what starts the work. */
export function useRelearn() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async (docs: Pick<Doc, "id" | "status">[]) => {
      for (const d of docs) {
        // A row that is already queued will not fire again, so nudge it through reading first.
        if (d.status === "pending") await supabase.from("documents").update({ status: "reading" }).eq("account_id", account.id).eq("id", d.id)
        unwrap(await supabase.from("documents").update({ status: "pending", error: null }).eq("account_id", account.id).eq("id", d.id).select("id").single())
      }
    },
    onSettled: refresh,
  })
}

export function useDeleteDocuments() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async (docs: Pick<Doc, "id" | "storage_path">[]) => {
      const paths = docs.map((d) => d.storage_path).filter((p): p is string => Boolean(p))
      if (paths.length) await supabase.storage.from("knowledge").remove(paths)
      unwrap(await supabase.from("documents").delete().eq("account_id", account.id).in("id", docs.map((d) => d.id)).select("id"))
    },
    onSettled: refresh,
  })
}

/* ---------- suggestions ---------- */

export function useTeachGap() {
  const { account } = useAccount()
  const create = useCreateDocuments()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async (v: { gap: Gap; question: string; phrasings: string[]; answer: string; productId: string | null }) => {
      const [doc] = await create.mutateAsync([
        {
          source_type: v.gap.source === "team_reply" ? "inbox_reply" : "gap",
          title: v.question,
          questions: v.phrasings,
          content: v.answer,
          product_id: v.productId,
        },
      ])
      unwrap(
        await supabase
          .from("kb_gaps")
          .update({ status: "answered", document_id: doc.id, product_id: v.productId })
          .eq("account_id", account.id)
          .eq("id", v.gap.id)
          .select("id")
          .single(),
      )
    },
    onSettled: refresh,
  })
}

export function useDismissGap() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string | null }) => {
      unwrap(await supabase.from("kb_gaps").update({ status: "dismissed", dismiss_reason: reason }).eq("account_id", account.id).eq("id", id).select("id").single())
    },
    onSettled: refresh,
  })
}

/* ---------- exam ---------- */

export function useSaveExamQuestion() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async (q: { question: string; must_mention: string[]; product_id?: string | null }) => {
      unwrap(await supabase.from("kb_exam_questions").insert({ ...q, account_id: account.id }).select("id").single())
    },
    onSettled: refresh,
  })
}

export function useDeleteExamQuestion() {
  const { account } = useAccount()
  const refresh = useInvalidateKnowledge()
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from("kb_exam_questions").delete().eq("account_id", account.id).eq("id", id).select("id"))
    },
    onSettled: refresh,
  })
}
