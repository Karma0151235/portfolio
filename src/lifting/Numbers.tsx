import styles from './lifting.module.css'

/** a graph's figures as a table, folded away */
export function Numbers({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className={styles.numbers}>
      <summary>Show the numbers</summary>
      <div tabIndex={0} role="region" aria-label="The numbers behind the graph">
        <table>
          <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, k) => <td key={k}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  )
}
