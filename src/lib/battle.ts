import { CHART, TYPES, findPokemon } from './data';

/** Damage multiplier of an attacking type against one or two defending types. */
export function multiplier(attacking: string, type1: string, type2: string | null): number {
  const row = CHART[attacking];
  return row[type1] * (type2 ? row[type2] : 1);
}

export interface Matchup {
  name: string;
  type1: string;
  type2: string | null;
  weak4x: string[];
  weak2x: string[];
  /** Resisted types; a quarter-damage resist is shown as "Grass (1/4)". */
  resists: string[];
  immune: string[];
}

/** Defensive matchup for a Pokémon, or null if the name isn't in the Pokédex. */
export function matchup(name: string): Matchup | null {
  const mon = findPokemon(name);
  if (!mon) return null;
  const result: Matchup = {
    name: mon.name,
    type1: mon.type1,
    type2: mon.type2,
    weak4x: [],
    weak2x: [],
    resists: [],
    immune: [],
  };
  for (const attacking of TYPES) {
    const m = multiplier(attacking, mon.type1, mon.type2);
    if (m === 0) result.immune.push(attacking);
    else if (m >= 4) result.weak4x.push(attacking);
    else if (m >= 2) result.weak2x.push(attacking);
    else if (m === 0.25) result.resists.push(`${attacking} (1/4)`);
    else if (m < 1) result.resists.push(attacking);
  }
  return result;
}

/**
 * Party members whose own type1 or type2 is an attacking type the enemy takes
 * 2x or more from. Goes by the members' types, not their moves.
 */
export function sendIn(enemy: string, party: string[]): string[] {
  const m = matchup(enemy);
  if (!m) return [];
  const strong = new Set([...m.weak4x, ...m.weak2x]);
  return party.filter((member) => {
    const mon = findPokemon(member);
    return !!mon && (strong.has(mon.type1) || (!!mon.type2 && strong.has(mon.type2)));
  });
}

export interface WeaknessCount {
  /** Members taking 2x or more. */
  weak: number;
  /** Members taking less than 1x (resist or immune). */
  resistOrImmune: number;
}

/** For each attacking type, how many party members are weak to it or resist it. */
export function partyWeakness(party: string[]): Record<string, WeaknessCount> {
  const members = party.map(findPokemon).filter((m) => !!m);
  const result: Record<string, WeaknessCount> = {};
  for (const attacking of TYPES) {
    let weak = 0;
    let resistOrImmune = 0;
    for (const mon of members) {
      const m = multiplier(attacking, mon.type1, mon.type2);
      if (m >= 2) weak++;
      else if (m < 1) resistOrImmune++;
    }
    result[attacking] = { weak, resistOrImmune };
  }
  return result;
}

/** 'red' when 3+ members are weak, 'orange' at exactly 2, otherwise none. */
export function weaknessLevel(weak: number): 'red' | 'orange' | null {
  if (weak >= 3) return 'red';
  if (weak === 2) return 'orange';
  return null;
}
