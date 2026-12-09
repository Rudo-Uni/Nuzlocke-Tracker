import { useState } from 'react';
import { TYPES } from '../lib/data';
import { boxMons, monName, monStats, monTyping, partyTypings, sortBox, toggleTeam, type BoxMon, type BoxSort } from '../lib/party';
import { nextEvolutions } from '../lib/evolution';
import { baseName, ifNextEvolutions } from '../lib/infiniteFusion';
import { MAX_PARTY, displayName, getEncounter } from '../lib/runs';
import type { Run } from '../lib/types';
import { MatchupHover } from './MatchupHover';
import { MonSprite } from './MonSprite';
import { PartyWeakness } from './PartyWeakness';
import { TypeBadge } from './TypeBadge';
import { useDetails } from './useDetails';
import { useEvolve, type FusionPart } from './useEvolve';

type StatusShown = 'all' | 'Alive' | 'Boxed';

const SHORT_STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];

/**
 * Every Pokémon still with you, as cards you can scan at a glance (sprite, name,
 * types, base stats), and the team you're building beside them. Click a card to
 * add it to the team or take it out.
 */
export function BoxPage({ run, onChange }: { run: Run; onChange: (run: Run) => void }) {
  const fusions = run.gameId === 'infinite-fusion';
  const [status, setStatus] = useState<StatusShown>('all');
  const [type, setType] = useState('');
  const [sort, setSort] = useState<BoxSort>('caught');
  const { details } = useDetails(!fusions);
  const { evolve, evolvePart, picker } = useEvolve(run, onChange);

  const all = boxMons(run);
  const shown = sortBox(
    all.filter(({ enc }) => {
      if (status !== 'all' && enc.status !== status) return false;
      if (!type) return true;
      const t = monTyping(run, enc);
      return !!t && (t.type1 === type || t.type2 === type);
    }),
    sort,
    run,
    details,
  );
  const full = run.party.length >= MAX_PARTY;

  return (
    <>
      <div className="tracker-left">
        <section className="card box-card">
          <div className="box-header">
            <h2>
              Box <span className="muted small">{all.length} Pokémon</span>
            </h2>
            <div className="box-filters">
              <div className="tabs" role="tablist" aria-label="Show">
                {(['all', 'Alive', 'Boxed'] as const).map((s) => (
                  <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)}>
                    {s === 'all' ? 'All' : s}
                  </button>
                ))}
              </div>
              <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
                <option value="">Any type</option>
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value as BoxSort)} aria-label="Sort by">
                <option value="caught">Catch order</option>
                <option value="total">Stat total</option>
                <option value="name">Name</option>
              </select>
            </div>
          </div>
          <p className="muted small box-hint">
            Click a Pokémon to add it to your team or take it out. Hover for its weaknesses.
          </p>
          {all.length === 0 ? (
            <p className="muted">Nothing here yet: Pokémon you mark Alive or Boxed on the Tracker show up here.</p>
          ) : shown.length === 0 ? (
            <p className="muted">No Pokémon match these filters.</p>
          ) : (
            <div className="box-grid">
              {shown.map((m) => (
                <BoxCard
                  key={m.id}
                  run={run}
                  mon={m}
                  fusions={fusions}
                  stats={monStats(run, m.enc, details)}
                  inTeam={run.party.includes(m.id)}
                  teamFull={full}
                  onToggle={() => onChange(toggleTeam(run, m.id))}
                  onEvolve={() => evolve(m.id)}
                  onEvolvePart={(part) => evolvePart(m.id, part)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
      <aside className="side">
        <div className="battle">
          <TeamCard run={run} fusions={fusions} onChange={onChange} />
          <PartyWeakness party={partyTypings(run)} />
        </div>
      </aside>
      {picker}
    </>
  );
}

function BoxCard({
  run,
  mon,
  fusions,
  stats,
  inTeam,
  teamFull,
  onToggle,
  onEvolve,
  onEvolvePart,
}: {
  run: Run;
  mon: BoxMon;
  fusions: boolean;
  stats: number[] | null;
  inTeam: boolean;
  teamFull: boolean;
  onToggle: () => void;
  onEvolve: () => void;
  onEvolvePart: (part: FusionPart) => void;
}) {
  const typing = monTyping(run, mon.enc);
  const name = monName(run, mon.enc) || '?';
  // "Linoone (Galarian)": the species on the first line, the form under it, so long names fit.
  const base = baseName(name);
  const form = base !== name ? name.slice(base.length).trim().replace(/^\(|\)$/g, '') : '';
  const blocked = !inTeam && teamFull;
  const action = inTeam
    ? `Click to take ${name} out of your team.`
    : blocked
      ? 'Your team is full: take someone out first.'
      : `Click to add ${name} to your team${mon.enc.status === 'Boxed' ? ' (marks it Alive)' : ''}.`;
  const title = `${name}, caught at ${mon.where}${mon.enc.status === 'Boxed' ? ' (Boxed)' : ''}. ${action}`;
  return (
    <MatchupHover typing={typing} className="box-card-wrap" focusable={false}>
      <div className={`box-mon${inTeam ? ' in-team' : ''}${blocked ? ' blocked' : ''}`}>
        <button className="box-toggle" aria-pressed={inTeam} aria-disabled={blocked || undefined} title={title} onClick={() => !blocked && onToggle()}>
          <div className="box-top">
            <div className="box-sprite">
              <MonSprite enc={mon.enc} fusions={fusions} size={64} />
            </div>
            <div className="box-info">
              <div className="box-name">{base}</div>
              {form && <div className="box-form muted">{form}</div>}
              <span className="types">
                {typing ? (
                  <>
                    <TypeBadge type={typing.type1} />
                    {typing.type2 && <TypeBadge type={typing.type2} />}
                  </>
                ) : (
                  <span className="unknown-type">?</span>
                )}
              </span>
            </div>
            {inTeam ? <span className="box-tag team">Team</span> : mon.enc.status === 'Boxed' && <span className="box-tag">Boxed</span>}
          </div>
          <MiniStats stats={stats} />
        </button>
        <EvolveButtons mon={mon} fusions={fusions} onEvolve={onEvolve} onEvolvePart={onEvolvePart} />
      </div>
    </MatchupHover>
  );
}

/** Evolve buttons under a card: one for a normal catch, head and body for a fusion. */
function EvolveButtons({
  mon,
  fusions,
  onEvolve,
  onEvolvePart,
}: {
  mon: BoxMon;
  fusions: boolean;
  onEvolve: () => void;
  onEvolvePart: (part: FusionPart) => void;
}) {
  const buttons: { label: string; title: string; onClick: () => void }[] = [];
  if (fusions) {
    for (const [part, label] of [['pokemon', 'head'], ['body', 'body']] as const) {
      const from = mon.enc[part].trim();
      const evos = from ? ifNextEvolutions(from) : [];
      if (!evos.length) continue;
      const title =
        evos.length === 1
          ? `Evolve the ${label} (${from}) into ${evos[0].to}: ${evos[0].how.join(' or ')}`
          : `Evolve the ${label} (${from}): ${evos.length} options`;
      buttons.push({ label: `Evolve ${label}`, title, onClick: () => onEvolvePart(part) });
    }
  } else {
    const from = displayName(mon.enc);
    const next = nextEvolutions(from);
    if (next.length)
      buttons.push({
        label: 'Evolve',
        title: next.length === 1 ? `Evolve ${from} into ${next[0]}` : `Evolve ${from} (${next.length} options)`,
        onClick: onEvolve,
      });
  }
  if (!buttons.length) return null;
  return (
    <div className="box-actions">
      {buttons.map((b) => (
        <button key={b.label} className="evolve-btn" title={b.title} onClick={b.onClick}>
          {b.label}
        </button>
      ))}
    </div>
  );
}

/** The six base stats in two rows of three, each with a small bar, and the total beside them. */
function MiniStats({ stats }: { stats: number[] | null }) {
  if (!stats) return <div className="mini-stats-missing muted">Base stats unknown</div>;
  return (
    <div className="mini-stats">
      {stats.map((v, i) => (
        <div key={SHORT_STATS[i]} className="mini-stat" title={`${SHORT_STATS[i]} ${v}`}>
          <span className="k">{SHORT_STATS[i]}</span>
          <span className="v">{v}</span>
          <span className="bar">
            <i className={statLevel(v)} style={{ width: `${Math.min(100, (v / 160) * 100)}%` }} />
          </span>
        </div>
      ))}
      <div className="mini-total" title="Base stat total">
        <span>Total</span>
        <b>{stats.reduce((a, b) => a + b, 0)}</b>
      </div>
    </div>
  );
}

function statLevel(value: number): string {
  if (value < 50) return 'low';
  if (value < 80) return 'mid';
  if (value < 110) return 'good';
  return 'high';
}

/** The team being built: six slots, each with a button to take it out. */
function TeamCard({ run, fusions, onChange }: { run: Run; fusions: boolean; onChange: (run: Run) => void }) {
  const slots = Array.from({ length: MAX_PARTY }, (_, i) => run.party[i]);
  return (
    <section className="card team-card">
      <h2>
        Your team <span className="muted small">{run.party.length}/{MAX_PARTY}</span>
      </h2>
      <ul className="team-list">
        {slots.map((id, i) => {
          if (!id) return <li key={`empty-${i}`} className="team-slot empty">Empty slot</li>;
          const enc = getEncounter(run, id);
          const typing = monTyping(run, enc);
          const name = monName(run, enc) || '?';
          return (
            <li key={id} className="team-slot">
              <span className="team-sprite">
                <MonSprite enc={enc} fusions={fusions} size={40} />
              </span>
              <span className="team-name">{name}</span>
              <span className="types">
                {typing && <TypeBadge type={typing.type1} />}
                {typing?.type2 && <TypeBadge type={typing.type2} />}
              </span>
              <button className="link" title={`Take ${name} out of your team`} onClick={() => onChange(toggleTeam(run, id))}>
                Remove
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
