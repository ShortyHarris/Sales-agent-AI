import { Field, FormError } from "@/components/FormBits"
import { Input } from "@/components/ui/input"
import { useLogoUpload } from "./useLogoUpload"

export function LogoField() {
  const upload = useLogoUpload()
  return (
    <div className="space-y-1">
      <Field label="Logo" hint="PNG, JPG or WebP. Saved as soon as you choose it.">
        {(id) => (
          <Input
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={upload.isPending}
            className="py-1.5"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) upload.mutate(file)
              e.target.value = ""
            }}
          />
        )}
      </Field>
      <p role="status" className="text-xs text-muted">
        {upload.isPending ? "Uploading" : upload.isSuccess ? "Logo saved" : ""}
      </p>
      <FormError error={upload.error} />
    </div>
  )
}
