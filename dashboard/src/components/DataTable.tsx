/** Table view of a chart's numbers. */
export function DataTable({ head, rows }: { head: [string, string]; rows: [string, string | number][] }) {
  return (
    <details className="mt-2 text-xs text-muted">
      <summary className="cursor-pointer">View as table</summary>
      <table className="mt-2 w-full max-w-xs">
        <thead>
          <tr className="text-left">
            <th>{head[0]}</th>
            <th>{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="tabular-nums">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
