import { findPokemon } from '../lib/data';
import { MAX_PARTY, displayName, getEncounter, runLocations, statusCounts, toggleParty } from '../lib/runs';
import type { Run } from '../lib/types';
import { Sprite } from './Sprite';
import { PokemonTypes, TYPE_COLORS } from './TypeBadge';

interface Props {
  run: Run;
  onChange: (run: Run) => void;
}

export function PartyPanel({ run, onChange }: Props) {
  const fusions = run.gameId === 'infinite-fusion';
  const counts = statusCounts(run);
  const locations = runLocations(run);
  const slots = Array.from({ length: MAX_PARTY }, (_, i) => run.party[i]);

  return (
    <section className="card party">
      <div className="party-header">
        <h2>Party</h2>
        <div className="counts">
          <span className="count alive">Alive {counts.Alive}</span>
          <span className="count boxed">Boxed {counts.Boxed}</span>
          <span className="count dead">Dead {counts.Dead}</span>
        </div>
      </div>
      <div className="party-grid">
        {slots.map((id, i) => {
          if (!id) {
            return (
              <div key={`empty-${i}`} className="party-card empty">
                Empty slot
              </div>
            );
          }
          const enc = getEncounter(run, id);
          const name = displayName(enc);
          const where = locations.find((l) => l.id === id)?.name ?? id;
          return (
            <div key={id} className="party-card">
              {fusions && <FusionBar head={enc.pokemon} body={enc.body} />}
              <div className="party-sprites">
                {fusions && enc.body.trim() ? (
                  <>
                    <Sprite name={enc.pokemon} size={88} />
                    <span className="fusion-plus">+</span>
                    <Sprite name={enc.body} size={88} />
                  </>
                ) : (
                  <Sprite name={name} />
                )}
              </div>
              <div className="party-name">{enc.nickname || name || '?'}</div>
              <div className="party-species">
                {fusions ? [enc.pokemon, enc.body].filter(Boolean).join(' + ') : name}
              </div>
              {!fusions && <PokemonTypes name={name} />}
              <div className="party-foot">
                <span className="muted">{where}</span>
                <button className="link" onClick={() => onChange(toggleParty(run, id))} title="Remove from party">
                  Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {run.party.length === 0 && (
        <p className="muted">Tick "Party" on any Alive Pokémon in the list below to add it here.</p>
      )}
    </section>
  );
}

/** Two-tone bar: head colour on the left, body colour on the right (by each one's first type). */
function FusionBar({ head, body }: { head: string; body: string }) {
  const colour = (name: string) => TYPE_COLORS[findPokemon(name)?.type1 ?? ''] ?? '#6b7280';
  const left = colour(head);
  const right = body.trim() ? colour(body) : left;
  return <div className="fusion-bar" style={{ background: `linear-gradient(90deg, ${left} 50%, ${right} 50%)` }} />;
}
