// Step 1, over two screens: who you are, then how the chat looks. Used to create the business and to edit it afterwards.
import { WIDGET_COLORS } from "@/lib/color"
import { useEffect, useRef, useState } from "react"
import { ImageIcon, Upload } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { AuthField } from "@/features/auth/AuthParts"
import { toPng } from "@/features/settings/toPng"
import { errorMessage, normaliseUrl } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Shell } from "./Shell"

export type Business = { name: string; website: string; color: string; logo: Blob | null }

type Props = {
  initial: { name: string; website: string; color: string; logoUrl: string | null }
  onSubmit: (values: Business) => Promise<void>
  exitTo?: string
}

const COLORS = WIDGET_COLORS.map((c) => c.value)

export function BusinessStep({ initial, onSubmit, exitTo }: Props) {
  const [screen, setScreen] = useState<"details" | "look">("details")
  const [name, setName] = useState(initial.name)
  const [website, setWebsite] = useState(initial.website)
  const [color, setColor] = useState(initial.color)
  const [logo, setLogo] = useState<Blob | null>(null)
  const [logoUrl, setLogoUrl] = useState(initial.logoUrl)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!logo) return
    const url = URL.createObjectURL(logo)
    setLogoUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [logo])

  async function choose(file: File) {
    setError(null)
    try {
      setLogo(await toPng(file))
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function next() {
    const url = normaliseUrl(website)
    if (!url) return setError("Enter a valid website address, like example.com.")
    setError(null)
    if (screen === "details") return setScreen("look")
    setBusy(true)
    try {
      await onSubmit({ name: name.trim(), website: url, color, logo })
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  if (screen === "details") {
    return (
      <Shell
        key="details"
        step={1}
        within={0.5}
        title="Let's meet your business"
        subtitle="We read your website, so your agent can answer questions about you from the start."
        exitTo={exitTo}
        onNext={() => void next()}
        nextDisabled={!name.trim() || !website.trim()}
        error={error}
      >
        <AuthField label="Business name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <AuthField label="Website" required inputMode="url" placeholder="example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </Shell>
    )
  }

  return (
    <Shell
      key="look"
      step={1}
      title="Make the chat yours"
      subtitle="Visitors see your logo and colour. You can change both later in Settings."
      exitTo={exitTo}
      onBack={() => setScreen("details")}
      onNext={() => void next()}
      busy={busy}
      nextLabel={busy ? "Saving" : "Continue"}
      error={error}
    >
      <div className="flex items-center gap-4 rounded-2xl border border-solid border-hairline p-4">
        <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mist text-ink-muted">
          {logoUrl ? <img src={logoUrl} alt="Your logo" className="size-full object-cover" /> : <ImageIcon aria-hidden className="size-7" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[15px] font-semibold">Your logo</p>
          <p className="m-0 text-[13px] text-ink-muted">PNG, JPG or WebP, under 5 MB</p>
        </div>
        <Button variant="outline" onClick={() => input.current?.click()}>
          <Upload />
          {logoUrl ? "Replace" : "Upload"}
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void choose(file)
            e.target.value = ""
          }}
        />
      </div>

      <fieldset className="m-0 rounded-2xl border border-solid border-hairline p-4">
        <legend className="sr-only">Chat colour</legend>
        <p aria-hidden className="m-0 text-[15px] font-semibold">
          Chat colour
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              style={{ backgroundColor: c }}
              className={cn("size-9 cursor-pointer rounded-full border-0 transition-shadow", color === c && "shadow-[0_0_0_2px_#fff,0_0_0_4px_#1f1f1f]")}
            />
          ))}
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-muted">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-solid border-hairline bg-white p-1" />
            Your own
          </label>
        </div>
      </fieldset>
    </Shell>
  )
}
