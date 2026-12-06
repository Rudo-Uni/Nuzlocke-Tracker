import { CHART, TYPES, findPokemon } from './data';
import { findIF } from './infiniteFusion';

/** A name plus its one or two types: a single Pokémon or an Infinite Fusion. */
export interface Typing {
  name: string;
  type1: string;
  type2: string | null;
}

/** Types of a single Pokémon, or null if the name isn't in the Pokédex. */
export function typingOf(name: string | null | undefined): Typing | null {
  const mon = findPokemon(name);
  return mon ? { name: mon.name, type1: mon.type1, type2: mon.type2 } : null;
}

/** Types of a Pokémon in Infinite Fusion: the game's own data first, then the main-series Pokédex. */
export function ifTypingOf(name: string | null | undefined): Typing | null {
  const e = findIF(name);
  return e ? { name: e.name, type1: e.type1, type2: e.type2 } : typingOf(name);
}

/**
 * Infinite Fusion typing, as the game works it out (FusedSpecies.rb), using
 * the game's own species types:
 * - first type: the head's first type; a Normal/Flying head counts as Flying;
 * - second type: the body's second type (its only type if it has one), or the
 *   body's first type when that would repeat the first type.
 * If both still match, the fusion has one type. With no body, the head's own
 * types are used. Null if either name isn't in the Pokédex.
 */
export function fusionTyping(head: string, body: string): Typing | null {
  const h = ifTypingOf(head);
  if (!h) return null;
  if (!body.trim()) return h;
  const b = ifTypingOf(body);
  if (!b) return null;
  const type1 = h.type1 === 'Normal' && h.type2 === 'Flying' ? 'Flying' : h.type1;
  let type2 = b.type2 ?? b.type1;
  if (type2 === type1) type2 = b.type1;
  return { name: `${h.name}/${b.name}`, type1, type2: type2 === type1 ? null : type2 };
}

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
  const t = typingOf(name);
  return t ? matchupOf(t) : null;
}

/** Defensive matchup for any typing (single Pokémon or fusion). */
export function matchupOf(mon: Typing): Matchup {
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
  const e = typingOf(enemy);
  if (!e) return [];
  const known = party.map(typingOf).filter((t) => !!t);
  // Keep the names as the user typed them.
  const picked = new Set(sendInFor(e, known).map((n) => n.toLowerCase()));
  return party.filter((member) => picked.has(member.trim().toLowerCase()));
}

/** sendIn for typings: names of party members with a type the enemy is weak to. */
export function sendInFor(enemy: Typing, party: Typing[]): string[] {
  const m = matchupOf(enemy);
  const strong = new Set([...m.weak4x, ...m.weak2x]);
  return party
    .filter((mon) => strong.has(mon.type1) || (!!mon.type2 && strong.has(mon.type2)))
    .map((mon) => mon.name);
}

/** A party member to keep out: the enemy's own types hit it for 2x or more. */
export interface Avoid {
  name: string;
  /** Highest damage multiplier from the enemy's types (2 or 4). */
  worst: number;
  /** The enemy's types that hit it for 2x or more. */
  types: string[];
}

/**
 * Party members the enemy's own types hit for 2x or more, worst first.
 * Goes by types only, like sendIn.
 */
export function avoidFor(enemy: Typing, party: Typing[]): Avoid[] {
  const enemyTypes = [enemy.type1, ...(enemy.type2 ? [enemy.type2] : [])];
  const result: Avoid[] = [];
  for (const mon of party) {
    const hits = enemyTypes.map((t) => ({ t, m: multiplier(t, mon.type1, mon.type2) })).filter((h) => h.m >= 2);
    if (hits.length) result.push({ name: mon.name, worst: Math.max(...hits.map((h) => h.m)), types: hits.map((h) => h.t) });
  }
  return result.sort((a, b) => b.worst - a.worst);
}

export interface WeaknessCount {
  /** Members taking 2x or more. */
  weak: number;
  /** Members taking less than 1x (resist or immune). */
  resistOrImmune: number;
}

/** For each attacking type, how many party members are weak to it or resist it. */
export function partyWeakness(party: string[]): Record<string, WeaknessCount> {
  return partyWeaknessFor(party.map(typingOf).filter((m) => !!m));
}

/** partyWeakness for typings (single Pokémon or fusions). */
export function partyWeaknessFor(members: Typing[]): Record<string, WeaknessCount> {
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

/** What a Pokémon's own types hit for: the best of its types against each defending type. */
export interface Attack {
  x2: string[];
  x1: string[];
  half: string[];
  none: string[];
}

export function attackOf(mon: Typing): Attack {
  const result: Attack = { x2: [], x1: [], half: [], none: [] };
  const own = [mon.type1, ...(mon.type2 ? [mon.type2] : [])];
  for (const defending of TYPES) {
    const best = Math.max(...own.map((t) => CHART[t][defending]));
    if (best >= 2) result.x2.push(defending);
    else if (best === 1) result.x1.push(defending);
    else if (best > 0) result.half.push(defending);
    else result.none.push(defending);
  }
  return result;
}
