import { Avatar, Style } from "@dicebear/core"
import blobs from "@dicebear/styles/blobs.json"
import { useMemo } from "react"
import { cn } from "@/lib/utils"

const style = new Style(blobs)

/**
 * A DiceBear blob for a site visitor. Generated in the browser, so no visitor data leaves the app.
 * Seed it with the thread id: the blob then stays the same after the visitor shares a name.
 */
export function ContactAvatar({ seed, className }: { seed: string; className?: string }) {
  const src = useMemo(() => new Avatar(style, { seed }).toDataUri(), [seed])
  return <img src={src} alt="" className={cn("size-9 shrink-0 rounded-full", className)} />
}
