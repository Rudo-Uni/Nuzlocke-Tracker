import { useState } from 'react';
import { NATURE_STATS, natureFor, searchAbilities, searchNatures, type Ability, type Nature } from '../lib/lookups';

const MAX_RESULTS = 8;
/** Short stat names for the nature grid's headings. */
const SHORT: Record<string, string> = { Attack: 'Atk', Defense: 'Def', 'Sp. Atk': 'SpA', 'Sp. Def': 'SpD', Speed: 'Spe' };

/** Look up what an ability or a nature does. */
export function LookupPanel() {
  const [tab, setTab] = useState<'abilities' | 'natures'>('abilities');
  return (
    <section className="card lookup">
      <div className="lookup-head">
        <h2>Lookup</h2>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'abilities'} onClick={() => setTab('abilities')}>
            Abilities
          </button>
          <button role="tab" aria-selected={tab === 'natures'} onClick={() => setTab('natures')}>
            Natures
          </button>
        </div>
      </div>
      {tab === 'abilities' ? <AbilityLookup /> : <NatureLookup />}
    </section>
  );
}

function AbilityLookup() {
  const [query, setQuery] = useState('');
  const results = searchAbilities(query);
  return (
    <>
      <input
        type="search"
        className="lookup-input"
        aria-label="Search abilities"
        placeholder="Ability name, or a word like “paralyze”…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim() && !results.length && (
        <p className="muted small">No ability matches “{query.trim()}”.</p>
      )}
      <ul className="lookup-results">
        {results.slice(0, MAX_RESULTS).map((a) => (
          <AbilityItem key={a.name} ability={a} />
        ))}
      </ul>
      {results.length > MAX_RESULTS && (
        <p className="muted small">{results.length - MAX_RESULTS} more: keep typing to narrow it down.</p>
      )}
    </>
  );
}

function AbilityItem({ ability: a }: { ability: Ability }) {
  return (
    <li>
      <div className="lookup-name">
        <strong>{a.name}</strong>
        <span className="muted small">Gen {a.gen}</span>
      </div>
      <div>{a.effect}</div>
    </li>
  );
}

function NatureLookup() {
  const [query, setQuery] = useState('');
  const found = searchNatures(query);
  const picked = new Set(found.map((n) => n.name));
  return (
    <>
      <input
        type="search"
        className="lookup-input"
        aria-label="Search natures"
        placeholder="Nature name, e.g. Adamant…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim() && !found.length && <p className="muted small">No nature called “{query.trim()}”.</p>}
      <ul className="lookup-results">
        {found.map((n) => (
          <li key={n.name}>
            <strong>{n.name}</strong>: <NatureEffect nature={n} />
          </li>
        ))}
      </ul>
      <table className="nature-grid">
        <caption className="muted small">Row: stat raised 10% · Column: stat lowered 10% · Atk, Def, SpA (Sp. Atk), SpD (Sp. Def), Spe (Speed)</caption>
        <thead>
          <tr>
            <th />
            {NATURE_STATS.map((s) => (
              <th key={s} scope="col" title={`${s} lowered`}>
                −{SHORT[s]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {NATURE_STATS.map((up) => (
            <tr key={up}>
              <th scope="row" title={`${up} raised`}>
                +{SHORT[up]}
              </th>
              {NATURE_STATS.map((down) => {
                const n = natureFor(up, down);
                if (!n) return <td key={down} />;
                const cls = [up === down ? 'neutral' : '', picked.has(n.name) ? 'picked' : ''].join(' ').trim();
                return (
                  <td key={down} className={cls || undefined}>
                    <button className="link" onClick={() => setQuery(n.name)} title={describeNature(n)}>
                      {n.name}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function describeNature(n: Nature): string {
  return n.up ? `${n.name}: +${n.up}, −${n.down}` : `${n.name}: no effect on stats`;
}

function NatureEffect({ nature: n }: { nature: Nature }) {
  if (!n.up) return <span className="muted">no effect on stats (neutral)</span>;
  return (
    <>
      <span className="stat-up">+10% {n.up}</span>, <span className="stat-down">−10% {n.down}</span>
    </>
  );
}
