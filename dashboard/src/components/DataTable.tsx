/** Table view of a chart's numbers. */
export function DataTable({ head, rows }: { head: [string, string]; rows: [string, string | number][] }) {
  return (
    <details className="mt-2 text-xs text-muted">
      <summary className="w-fit cursor-pointer select-none hover:text-ink">View as table</summary>
      <table className="mt-2 w-full max-w-xs tabular-nums">
        <thead>
          <tr className="text-left">
            <th className="py-1 font-medium">{head[0]}</th>
            <th className="py-1 text-right font-medium">{head[1]}</th>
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
    </details>
  )
}
