import { TYPES } from '../lib/data';
import { partyWeaknessFor, weaknessLevel, type Typing } from '../lib/battle';
import { TypeBadge } from './TypeBadge';

/** How many party members each attacking type hits hard, and how many resist it. */
export function PartyWeakness({ party }: { party: Typing[] }) {
  const weakness = partyWeaknessFor(party);
  return (
    <section className="card">
      <h2>Party weakness check</h2>
      {party.length === 0 ? (
        <p className="muted">Add Pokémon to your party to see shared weaknesses.</p>
      ) : (
        <>
          <div className="weak-grid">
            {[0, 1, 2].map((i) => (
              <div key={i} className="weak-cell weak-head">
                <span>Type</span>
                <span className="n" title="Party members weak to it">Weak</span>
                <span className="n" title="Party members that resist it or are immune">Res</span>
              </div>
            ))}
            {TYPES.map((t) => {
              const { weak, resistOrImmune } = weakness[t];
              const level = weaknessLevel(weak);
              return (
                <div
                  key={t}
                  className={`weak-cell${level ? ` level-${level}` : ''}`}
                  title={`${t}: ${weak} weak, ${resistOrImmune} resist or immune`}
                >
                  <TypeBadge type={t} />
                  <span className={`n${weak ? '' : ' zero'}`}>{weak}</span>
                  <span className={`n${resistOrImmune ? '' : ' zero'}`}>{resistOrImmune}</span>
                </div>
              );
            })}
          </div>
          <p className="muted small">Weak: hits them for 2× or more · Res: resisted or no effect</p>
        </>
      )}
    </section>
  );
}
