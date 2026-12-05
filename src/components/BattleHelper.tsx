import { useState, type ReactNode } from 'react';
import { TYPES } from '../lib/data';
import { matchup, partyWeakness, sendIn, weaknessLevel } from '../lib/battle';
import { displayName, getEncounter } from '../lib/runs';
import type { Run } from '../lib/types';
import { Sprite } from './Sprite';
import { TypeBadge } from './TypeBadge';

export function BattleHelper({ run }: { run: Run }) {
  const [enemy, setEnemy] = useState('');
  const partyNames = run.party.map((id) => displayName(getEncounter(run, id))).filter(Boolean);
  const result = enemy.trim() ? matchup(enemy) : null;
  const send = enemy.trim() ? sendIn(enemy, partyNames) : [];
  const weakness = partyWeakness(partyNames);

  return (
    <div className="battle">
      <section className="card">
        <h2>Enemy lookup</h2>
        <input
          list="dex-names"
          placeholder="Type the enemy Pokémon…"
          value={enemy}
          onChange={(e) => setEnemy(e.target.value)}
          className="enemy-input"
        />
        {enemy.trim() && !result && <p className="unknown-type big">? Not in the Pokédex</p>}
        {result && (
          <div className="enemy-result">
          <Sprite name={result.name} size={128} className="enemy-sprite" />
          <div className="matchup">
            <Row label="Types">
              <TypeBadge type={result.type1} />
              {result.type2 && <TypeBadge type={result.type2} />}
            </Row>
            <Row label="4× weak" types={result.weak4x} />
            <Row label="2× weak" types={result.weak2x} />
            <Row label="Resists" types={result.resists} />
            <Row label="Immune" types={result.immune} />
            <Row label="Send in">
              {partyNames.length === 0 ? (
                <span className="muted">Add Pokémon to your party first.</span>
              ) : send.length ? (
                send.map((n) => (
                  <span key={n} className="chip">
                    {n}
                  </span>
                ))
              ) : (
                <span className="muted">No party member has a type it's weak to.</span>
              )}
            </Row>
          </div>
          </div>
        )}
        <p className="muted small">Goes by types only: abilities (like Levitate) and moves aren't counted.</p>
      </section>

      <section className="card">
        <h2>Party weakness check</h2>
        {partyNames.length === 0 ? (
          <p className="muted">Add Pokémon to your party to see shared weaknesses.</p>
        ) : (
          <table className="weakness">
            <thead>
              <tr>
                <th>Attacking type</th>
                <th>Weak</th>
                <th>Resist / immune</th>
              </tr>
            </thead>
            <tbody>
              {TYPES.map((t) => {
                const { weak, resistOrImmune } = weakness[t];
                const level = weaknessLevel(weak);
                return (
                  <tr key={t} className={level ? `level-${level}` : undefined}>
                    <td>
                      <TypeBadge type={t} />
                    </td>
                    <td className="center">{weak}</td>
                    <td className="center">{resistOrImmune}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Row({ label, types, children }: { label: string; types?: string[]; children?: ReactNode }) {
  return (
    <div className="matchup-row">
      <span className="matchup-label">{label}</span>
      <span className="matchup-values">
        {types ? types.length ? types.map((t) => <TypeBadge key={t} type={t} />) : <span className="muted">—</span> : children}
      </span>
    </div>
  );
}
