import { useState, type ReactNode } from 'react';
import { ALL_NAMES } from '../lib/data';
import { avoidFor, fusionTyping, matchupOf, sendInFor, typingOf } from '../lib/battle';
import { partyTypings } from '../lib/party';
import type { Run } from '../lib/types';
import { IF_NAMES, fusionName, plainSpriteName } from '../lib/infiniteFusion';
import { FusionSprite } from './FusionSprites';
import { NameInput } from './NameInput';
import { PartyWeakness } from './PartyWeakness';
import { Sprite } from './Sprite';
import { TypeBadge } from './TypeBadge';

/** Enemy lookup and party weakness check. */
export function BattleHelper({ run }: { run: Run }) {
  const fusions = run.gameId === 'infinite-fusion';
  const [enemy, setEnemy] = useState('');
  const [enemyBody, setEnemyBody] = useState('');
  const body = fusions ? enemyBody : '';

  const party = partyTypings(run);
  const enemyTyping = enemy.trim() ? (fusions ? fusionTyping(enemy, body) : typingOf(enemy)) : null;
  const result = enemyTyping ? matchupOf(enemyTyping) : null;
  const send = enemyTyping ? sendInFor(enemyTyping, party) : [];
  const avoid = enemyTyping ? avoidFor(enemyTyping, party) : [];
  const risky = new Set(avoid.map((a) => a.name));

  return (
    <div className="battle">
      <section className="card">
        <h2 className="helper-title">
          Enemy lookup
          <span className="muted small" title="Goes by types only: abilities (like Levitate) and moves aren't counted.">
            types only
          </span>
        </h2>
        {fusions ? (
          <div className="enemy-fusion">
            <NameInput
              names={IF_NAMES}
              spriteName={plainSpriteName}
              placeholder="Head"
              aria-label="Enemy head"
              value={enemy}
              onChange={setEnemy}
              className="enemy-input"
            />
            <span className="fusion-plus">+</span>
            <NameInput
              names={IF_NAMES}
              spriteName={plainSpriteName}
              placeholder="Body (empty if not fused)"
              aria-label="Enemy body"
              value={enemyBody}
              onChange={setEnemyBody}
              className="enemy-input"
            />
          </div>
        ) : (
          <NameInput
            names={ALL_NAMES}
            placeholder="Type the enemy Pokémon…"
            aria-label="Enemy Pokémon"
            value={enemy}
            onChange={setEnemy}
            className="enemy-input"
          />
        )}
        {enemy.trim() && !result && <p className="unknown-type big">? Not in the Pokédex</p>}
        {result && (
          <div className="enemy-result">
          {fusions ? (
            <FusionSprite
              head={enemy}
              body={body}
              size={112}
              fallback={
                body.trim() ? (
                  <div className="enemy-sprites">
                    <Sprite name={plainSpriteName(enemy)} size={80} />
                    <Sprite name={plainSpriteName(body)} size={80} />
                  </div>
                ) : (
                  <Sprite name={plainSpriteName(enemy)} size={96} className="enemy-sprite" />
                )
              }
            />
          ) : (
            <Sprite name={result.name} size={96} className="enemy-sprite" />
          )}
          <div className="matchup">
            {fusions && body.trim() && fusionName(enemy, body) && (
              <Row label="Name">
                <strong>{fusionName(enemy, body)}</strong>
              </Row>
            )}
            <Row label="Types">
              <TypeBadge type={result.type1} />
              {result.type2 && <TypeBadge type={result.type2} />}
            </Row>
            <Row label="4× weak" types={result.weak4x} />
            <Row label="2× weak" types={result.weak2x} />
            <Row label="Resists" types={result.resists} />
            <Row label="Immune" types={result.immune} />
            <Row label="Send in">
              {party.length === 0 ? (
                <span className="muted">Add Pokémon to your party first.</span>
              ) : send.length ? (
                send.map((n) =>
                  risky.has(n) ? (
                    <span key={n} className="chip risky" title="Also weak to the enemy's types: hits hard, but takes big hits too">
                      {n} ⚠
                    </span>
                  ) : (
                    <span key={n} className="chip">
                      {n}
                    </span>
                  ),
                )
              ) : (
                <span className="muted">No party member has a type it's weak to.</span>
              )}
            </Row>
            {party.length > 0 && (
              <Row label="Don't send in">
                {avoid.length ? (
                  avoid.map((a) => (
                    <span key={a.name} className={`chip avoid${a.worst >= 4 ? ' x4' : ''}`} title={`Takes ${a.worst}× from ${a.types.join(' and ')}`}>
                      {a.name} <span className="chip-note">{a.worst}× {a.types.join('/')}</span>
                    </span>
                  ))
                ) : (
                  <span className="muted">Nobody: its types don't hit anyone in your party for 2×.</span>
                )}
              </Row>
            )}
          </div>
          </div>
        )}
      </section>


      <PartyWeakness party={party} />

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
