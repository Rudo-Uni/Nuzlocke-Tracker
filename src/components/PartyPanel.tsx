import { fusionTyping, typingOf } from '../lib/battle';
import { MAX_PARTY, displayName, getEncounter, runLocations, statusCounts, toggleParty } from '../lib/runs';
import type { Run } from '../lib/types';
import { fusionName, plainSpriteName } from '../lib/infiniteFusion';
import { FusionSprite } from './FusionSprites';
import { MatchupHover } from './MatchupHover';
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
            <MatchupHover
              key={id}
              className="party-card"
              typing={fusions ? fusionTyping(enc.pokemon, enc.body) : typingOf(name)}
            >
              {fusions && <FusionBar head={enc.pokemon} body={enc.body} />}
              <div className="party-sprites">
                {fusions ? (
                  // The game's own sprite when the game folder is connected; otherwise head + body.
                  <FusionSprite
                    head={enc.pokemon}
                    body={enc.body}
                    size={112}
                    fallback={
                      enc.body.trim() ? (
                        <>
                          <Sprite name={plainSpriteName(enc.pokemon)} size={88} />
                          <span className="fusion-plus">+</span>
                          <Sprite name={plainSpriteName(enc.body)} size={88} />
                        </>
                      ) : (
                        <Sprite name={plainSpriteName(enc.pokemon)} />
                      )
                    }
                  />
                ) : (
                  <Sprite name={name} />
                )}
              </div>
              <div className="party-name">
                {fusions ? fusionName(enc.pokemon, enc.body) || enc.pokemon.trim() || '?' : enc.nickname || name || '?'}
              </div>
              {/* Species under the name: the fusion's parts, or the species when there's a nickname. */}
              {(fusions || (enc.nickname && enc.nickname !== name)) && (
                <div className="party-species">
                  {fusions ? [enc.pokemon, enc.body].filter(Boolean).join(' + ') : name}
                </div>
              )}
              <PokemonTypes name={fusions ? enc.pokemon : name} body={fusions ? enc.body : ''} fusion={fusions} />
              <div className="party-foot">
                <span className="muted">{where}</span>
                <button className="link" onClick={() => onChange(toggleParty(run, id))} title="Remove from party">
                  Remove
                </button>
              </div>
            </MatchupHover>
          );
        })}
      </div>
      {run.party.length === 0 && (
        <p className="muted">Tick "Party" on any Alive Pokémon in the list below to add it here.</p>
      )}
    </section>
  );
}

/** Two-tone bar in the fusion's colours: first type (from the head) left, second type (from the body) right. */
function FusionBar({ head, body }: { head: string; body: string }) {
  const t = fusionTyping(head, body);
  const left = TYPE_COLORS[t?.type1 ?? ''] ?? '#6b7280';
  const right = t?.type2 ? (TYPE_COLORS[t.type2] ?? left) : left;
  return <div className="fusion-bar" style={{ background: `linear-gradient(90deg, ${left} 50%, ${right} 50%)` }} />;
}
