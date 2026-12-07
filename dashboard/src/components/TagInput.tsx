import { X } from "@/components/icons"
import { useState } from "react"
import { Input } from "@/components/ui/input"

type Props = {
  id: string
  value: string[]
  onChange: (value: string[]) => void
  placeholder: string
  normalize: (raw: string) => string | null
  invalidMessage: string
}

export function TagInput({ id, value, onChange, placeholder, normalize, invalidMessage }: Props) {
  const [draft, setDraft] = useState("")
  const [invalid, setInvalid] = useState(false)

  function commit() {
    if (!draft.trim()) return
    const tag = normalize(draft.trim())
    if (!tag) return setInvalid(true)
    if (!value.includes(tag)) onChange([...value, tag])
    setDraft("")
    setInvalid(false)
  }

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <li key={tag} className="flex items-center gap-1 rounded-md bg-surface py-1 pl-2 pr-1 text-xs">
              {tag}
              <button type="button" className="relative rounded p-1 text-muted after:absolute after:-inset-1.5 transition-[transform,color] duration-150 hover:text-ink motion-safe:active:scale-90" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => {
          setDraft(e.target.value)
          setInvalid(false)
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault()
            commit()
          }
        }}
      />
      {invalid && <p className="text-xs text-danger">{invalidMessage}</p>}
    </div>
  )
}
