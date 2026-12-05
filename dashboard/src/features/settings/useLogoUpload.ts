import { useMutation } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { supabase } from "@/lib/supabase"
import { toPng } from "./toPng"

export function useLogoUpload() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  return useMutation({
    mutationFn: async (file: File) => {
      const png = await toPng(file)
      const bucket = supabase.storage.from("logos")
      const path = `${account.id}/logo.png`
      const options = { contentType: "image/png", cacheControl: "60" }
      // Plain insert first: an upsert needs a storage read policy that does not exist yet.
      const first = await bucket.upload(path, png, options)
      if (first.error) {
        if (!/exists|duplicate/i.test(first.error.message)) throw first.error
        const replaced = await bucket.update(path, png, options)
        if (replaced.error) throw new Error(`Could not replace the existing logo: ${replaced.error.message}`)
      }
      const { publicUrl } = bucket.getPublicUrl(path).data
      // The path never changes, so a version stamp stops browsers showing the old file.
      await update.mutateAsync({ widget_logo_url: `${publicUrl}?v=${Date.now()}` })
    },
  })
}
