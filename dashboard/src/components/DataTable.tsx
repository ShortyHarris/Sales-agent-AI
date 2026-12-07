import { cn } from "@/lib/utils"

type Props = { head: [string, string]; rows: [string, string | number][] }

/** A chart's numbers as a table. */
export function NumbersTable({ head, rows, className }: Props & { className?: string }) {
  return (
    <table className={cn("w-full tabular-nums", className)}>
      <thead>
        <tr className="text-left">
          <th className="sticky top-0 bg-panel py-1 font-medium">{head[0]}</th>
          <th className="sticky top-0 bg-panel py-1 text-right font-medium">{head[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-t">
            <td className="py-1">{label}</td>
            <td className="py-1 text-right">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The same table, tucked under a chart. */
export function DataTable(props: Props) {
  return (
    <details className="mt-2 text-xs text-muted">
      <summary className="w-fit cursor-pointer select-none hover:text-ink">View as table</summary>
      <NumbersTable {...props} className="mt-2 max-w-xs" />
    </details>
  )
}
