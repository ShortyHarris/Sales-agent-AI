import type { ReactNode } from "react"

export function Page({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) {
  return (
    // `relative` keeps absolutely positioned children (Radix's hidden form inputs) inside this scroller.
    <div className="relative h-full overflow-y-auto">
      <header className="border-b px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="type-page">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">{children}</div>
    </div>
  )
}
