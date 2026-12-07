import { useMutation } from "@tanstack/react-query"
import { useAccount } from "@/features/auth/AccountProvider"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { toPng } from "./toPng"
import { uploadLogo } from "./uploadLogo"

export function useLogoUpload() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  return useMutation({
    mutationFn: async (file: File) => {
      await update.mutateAsync({ widget_logo_url: await uploadLogo(account.id, await toPng(file)) })
    },
  })
}
