import { useEffect, useState } from 'react';
import {
  SPECIES,
  evolutionFamily,
  findSpecies,
  loadDetails,
  speciesById,
  type DetailsTable,
  type FamilyNode,
} from '../lib/speciesDetails';
import { LookupPanel } from './LookupPanel';
import { NameInput } from './NameInput';
import { Sprite } from './Sprite';
import { StatBars } from './StatBars';
import { TypeBadge } from './TypeBadge';

const SPECIES_LIST = SPECIES.map((p) => p.name);

/** The Pokédex page: look up a Pokémon's types, base stats and evolutions (normal forms). */
export function PokedexPage({ name, onSelect }: { name: string; onSelect: (name: string, push: boolean) => void }) {
  const [query, setQuery] = useState(name);
  const [table, setTable] = useState<DetailsTable | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  // Follow the address (back/forward buttons, clicking an evolution).
  useEffect(() => setQuery(name), [name]);

  useEffect(() => {
    loadDetails().then(setTable, () => setLoadFailed(true));
  }, []);

  const mon = findSpecies(query);
  const details = mon && table ? table[mon.id] : undefined;

  const type = (value: string) => {
    setQuery(value);
    const found = findSpecies(value);
    if (found) onSelect(found.name, false);
  };
  const open = (id: number) => {
    const p = speciesById(id);
    if (p) onSelect(p.name, true);
  };

  return (
    <div className="pokedex">
      <section className="card dex-search">
        <h2>Pokédex</h2>
        <NameInput
          names={SPECIES_LIST}
          className="lookup-input"
          aria-label="Search Pokémon"
          placeholder="Type a Pokémon, e.g. Ralts…"
          value={query}
          onChange={type}
        />
        {loadFailed && <p className="warn-text small">Couldn't load stats and evolutions. Check your connection and reload.</p>}
      </section>

      {mon && (
        <>
          <div className="dex-top">
            <section className="card dex-summary">
              <Sprite key={mon.name} name={mon.name} size={192} />
              <div>
                <div className="muted">#{String(mon.id).padStart(4, '0')}</div>
                <h2 className="dex-name">{mon.name}</h2>
                <div className="dex-types">
                  <TypeBadge type={mon.type1} />
                  {mon.type2 && <TypeBadge type={mon.type2} />}
                </div>
              </div>
            </section>

            <section className="card dex-stats">
              <h2>Base stats</h2>
              {details ? <StatBars stats={details.stats} /> : <p className="muted small">Loading…</p>}
            </section>
          </div>

          <section className="card dex-evolutions">
            <h2>Evolutions</h2>
            {table ? (
              <Family node={evolutionFamily(mon.id, table)} current={mon.id} onOpen={open} />
            ) : (
              <p className="muted small">Loading…</p>
            )}
            <p className="muted small">
              Methods are from the main-series games. Fan games sometimes change them, especially trade evolutions.
            </p>
          </section>
        </>
      )}

      {/* Abilities and natures, for any game. */}
      <LookupPanel />
    </div>
  );
}

/** An evolution family as a tree: each stage, then an arrow with how it evolves, then the next stage. */
function Family({ node, current, onOpen }: { node: FamilyNode; current: number; onOpen: (id: number) => void }) {
  if (!node.next.length && node.id === current) return <p className="muted">{speciesById(current)?.name} doesn't evolve.</p>;
  return (
    <div className="evo-tree">
      <FamilyBranch node={node} current={current} onOpen={onOpen} />
    </div>
  );
}

function FamilyBranch({ node, current, onOpen }: { node: FamilyNode; current: number; onOpen: (id: number) => void }) {
  const p = speciesById(node.id);
  if (!p) return null;
  return (
    <div className="evo-node">
      <button
        className={`evo-mon${node.id === current ? ' current' : ''}`}
        onClick={() => onOpen(node.id)}
        aria-current={node.id === current ? 'true' : undefined}
      >
        <Sprite key={p.name} name={p.name} size={72} />
        <span>{p.name}</span>
      </button>
      {node.next.length > 0 && (
        <div className={`evo-branches${node.next.length > 3 ? ' many' : ''}`}>
          {node.next.map((child) => (
            <div key={child.id} className="evo-branch">
              <div className="evo-how">
                {child.how.map((h, i) => (
                  <div key={h}>
                    {i > 0 && <span className="muted">or </span>}
                    {h}
                  </div>
                ))}
                <div className="evo-arrow" aria-hidden="true">
                  →
                </div>
              </div>
              <FamilyBranch node={child} current={current} onOpen={onOpen} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
