// What the tracker shows for one caught Pokémon, the same everywhere (party,
// box, battle helper): its name, typing and base stats, fusions included.
import { fusionTyping, typingOf, type Typing } from './battle';
import { fusionName, fusionStats } from './infiniteFusion';
import { MAX_PARTY, displayName, getEncounter, runLocations, toggleParty, updateEncounter } from './runs';
import { findSpecies, type DetailsTable } from './speciesDetails';
import type { Encounter, Run } from './types';

const isFusionRun = (run: Run) => run.gameId === 'infinite-fusion';

/** Name to show: the fusion's in-game name (Litchum), or the nickname, or the species. */
export function monName(run: Run, enc: Encounter): string {
  if (isFusionRun(run)) return fusionName(enc.pokemon, enc.body) || enc.pokemon.trim();
  return enc.nickname.trim() || displayName(enc);
}

/** Typing, named the way monName names it. */
export function monTyping(run: Run, enc: Encounter): Typing | null {
  const t = isFusionRun(run) ? fusionTyping(enc.pokemon, enc.body) : typingOf(displayName(enc));
  return t && { ...t, name: monName(run, enc) || t.name };
}

/**
 * Base stats: Infinite Fusion's own (combined for a fusion); otherwise the
 * Pokédex stats of the current form, which need the details table loaded.
 */
export function monStats(run: Run, enc: Encounter, details: DetailsTable | null): number[] | null {
  if (isFusionRun(run)) return fusionStats(enc.pokemon, enc.body);
  const sp = findSpecies(displayName(enc));
  return (sp && details?.[sp.id]?.stats) || null;
}

/** The party as typings, for the battle helper and the weakness check. */
export function partyTypings(run: Run): Typing[] {
  return run.party.map((id) => monTyping(run, getEncounter(run, id))).filter((t): t is Typing => !!t);
}

/** One Pokémon in the box: where it was caught and its encounter. */
export interface BoxMon {
  id: string;
  where: string;
  enc: Encounter;
}

/**
 * Everything still with you (Alive or Boxed), in the order the locations come
 * in the run, party members included.
 */
export function boxMons(run: Run): BoxMon[] {
  return runLocations(run)
    .map((loc) => ({ id: loc.id, where: loc.name, enc: getEncounter(run, loc.id) }))
    .filter(({ enc }) => enc.pokemon.trim() && (enc.status === 'Alive' || enc.status === 'Boxed'));
}

export type BoxSort = 'caught' | 'total' | 'name';

/** Sorted copy: catch order, base stat total (highest first, unknown last) or name. */
export function sortBox(mons: BoxMon[], sort: BoxSort, run: Run, details: DetailsTable | null): BoxMon[] {
  if (sort === 'caught') return mons;
  const total = (m: BoxMon) => monStats(run, m.enc, details)?.reduce((a, b) => a + b, 0) ?? -1;
  const name = (m: BoxMon) => monName(run, m.enc).toLowerCase();
  return [...mons].sort((a, b) => (sort === 'total' ? total(b) - total(a) : 0) || name(a).localeCompare(name(b)));
}

/**
 * Add to the team, or take out of it. A Boxed Pokémon is set to Alive as it
 * joins (only Alive Pokémon can be in the party). Nothing happens if the team is full.
 */
export function toggleTeam(run: Run, id: string): Run {
  if (run.party.includes(id)) return toggleParty(run, id);
  if (run.party.length >= MAX_PARTY) return run;
  const ready = getEncounter(run, id).status === 'Boxed' ? updateEncounter(run, id, { status: 'Alive' }) : run;
  return toggleParty(ready, id);
}
