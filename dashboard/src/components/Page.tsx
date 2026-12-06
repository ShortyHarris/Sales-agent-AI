import type { ReactNode } from "react"

export function Page({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    // `relative` keeps absolutely positioned children (Radix's hidden form inputs) inside this scroller.
    <div className="relative h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <header>
          <h1 className="text-lg font-semibold">{title}</h1>
          {subtitle && <p className="text-muted">{subtitle}</p>}
        </header>
        {children}
      </div>
    </div>
  )
}
