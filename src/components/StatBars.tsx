import { STAT_NAMES } from '../lib/speciesDetails';

/** Bar colour by how high a base stat is. */
function statLevel(value: number): string {
  if (value < 50) return 'low';
  if (value < 80) return 'mid';
  if (value < 110) return 'good';
  return 'high';
}

/** Base stats as a table of bars with a total, on the Pokédex page and in hover cards. */
export function StatBars({ stats, compact = false }: { stats: number[]; compact?: boolean }) {
  const total = stats.reduce((a, b) => a + b, 0);
  return (
    <table className={`stat-table${compact ? ' compact' : ''}`}>
      <tbody>
        {stats.map((value, i) => (
          <tr key={STAT_NAMES[i]}>
            <th scope="row">{STAT_NAMES[i]}</th>
            <td className="stat-value">{value}</td>
            <td className="stat-bar-cell">
              <div className={`stat-bar ${statLevel(value)}`} style={{ width: `${Math.min(100, (value / 200) * 100)}%` }} />
            </td>
          </tr>
        ))}
        <tr className="stat-total">
          <th scope="row">Total</th>
          <td className="stat-value">{total}</td>
          <td />
        </tr>
      </tbody>
    </table>
  );
}
