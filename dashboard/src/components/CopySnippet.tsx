import { Check, Copy } from "@/components/icons"
import { useState } from "react"
import { Button } from "@/components/ui/button"

export function CopySnippet({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setState("copied")
    } catch {
      setState("failed")
    }
    setTimeout(() => setState("idle"), 2500)
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <pre className="whitespace-pre-wrap break-words bg-surface p-3 text-xs leading-5">
        <code>{code}</code>
      </pre>
      <div className="flex items-center justify-end gap-2 border-t px-2 py-1.5">
        {state === "failed" && <span className="text-xs text-danger">Copy failed. Select the text instead.</span>}
        <Button variant="outline" size="sm" className="min-w-[92px]" onClick={() => void copy()}>
          <span key={state} className="flex items-center gap-2 duration-150 animate-in fade-in-0 zoom-in-95">
            {state === "copied" ? <Check /> : <Copy />}
            {state === "copied" ? "Copied" : "Copy"}
          </span>
        </Button>
      </div>
    </div>
  )
}
