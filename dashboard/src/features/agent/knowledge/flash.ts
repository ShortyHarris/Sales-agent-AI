import { useSyncExternalStore } from "react"

// Ids of documents whose status just changed, so their rows can flash briefly.
let ids: ReadonlySet<string> = new Set()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function flash(id: string) {
  ids = new Set(ids).add(id)
  emit()
  setTimeout(() => {
    const copy = new Set(ids)
    copy.delete(id)
    ids = copy
    emit()
  }, 2200)
}

export const useFlashing = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => void listeners.delete(cb)
    },
    () => ids,
  )
