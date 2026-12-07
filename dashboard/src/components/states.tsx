import { AlertCircle } from "@/components/icons"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { errorMessage } from "@/lib/format"

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 p-4 duration-200 animate-in fade-in-0 fill-mode-both [animation-delay:120ms]" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1 px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="max-w-sm text-muted">{hint}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <AlertCircle className="size-5 text-danger" />
      <p className="font-medium">Could not load this</p>
      <p className="max-w-sm break-words text-muted">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

type QueryLike<T> = { data: T | undefined; error: unknown; refetch: () => unknown }

type QueryViewProps<T> = {
  query: QueryLike<T>
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  rows?: number
  /** Replaces the list skeleton when the content has a different shape. */
  skeleton?: ReactNode
  children: (data: T) => ReactNode
}

/** Renders skeleton, error, empty or content for one query. */
export function QueryView<T>({ query, isEmpty, empty, rows, skeleton, children }: QueryViewProps<T>) {
  if (query.data === undefined) {
    if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
    return <>{skeleton ?? <ListSkeleton rows={rows} />}</>
  }
  if (empty && isEmpty?.(query.data)) return <>{empty}</>
  return <>{children(query.data)}</>
}

export function FullScreenLoader() {
  return (
    <div className="mx-auto max-w-sm pt-24">
      <ListSkeleton rows={3} />
    </div>
  )
}
