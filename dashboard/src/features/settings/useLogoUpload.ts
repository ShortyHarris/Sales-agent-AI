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
      // Overwrites the account's logo in place. Needs the members' read rule on the logos bucket (logos_member_select).
      const up = await bucket.upload(path, png, { contentType: "image/png", cacheControl: "60", upsert: true })
      if (up.error) throw new Error(`Could not save the logo: ${up.error.message}`)
      const { publicUrl } = bucket.getPublicUrl(path).data
      // The path never changes, so a version stamp stops browsers showing the old file.
      await update.mutateAsync({ widget_logo_url: `${publicUrl}?v=${Date.now()}` })
    },
  })
}
