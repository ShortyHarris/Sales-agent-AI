import { ImageIcon, Upload } from "@/components/icons"
import { useRef } from "react"
import { FormError } from "@/components/FormBits"
import { Button } from "@/components/ui/button"
import { useAccount } from "@/features/auth/AccountProvider"
import { useLogoUpload } from "./useLogoUpload"

export function LogoField() {
  const { account } = useAccount()
  const upload = useLogoUpload()
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">Logo</p>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-surface text-muted">
          {account.widget_logo_url ? <img src={account.widget_logo_url} alt="Current logo" className="size-full object-cover" /> : <ImageIcon aria-hidden className="size-5" />}
        </span>
        <Button variant="outline" size="sm" disabled={upload.isPending} onClick={() => input.current?.click()}>
          <Upload />
          {upload.isPending ? "Uploading" : account.widget_logo_url ? "Replace logo" : "Upload logo"}
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload.mutate(file)
            e.target.value = ""
          }}
        />
      </div>
      <p className="text-xs text-muted">PNG, JPG or WebP. Saved as soon as you choose it.</p>
      <p role="status" className="sr-only">
        {upload.isPending ? "Uploading" : upload.isSuccess ? "Logo saved" : ""}
      </p>
      <FormError error={upload.error} />
    </div>
  )
}
