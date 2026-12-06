import { findPokemon } from './data';
import type { Encounter, Location } from './types';

/** What a Pokémon can evolve into (every later form, branches included). */
export function evolutionOptions(name: string): string[] {
  return findPokemon(name)?.evolvesInto ?? [];
}

/**
 * The very next stage(s) only. `evolvesInto` lists every later form, so a
 * form that some other later form evolves into is a later stage, not a next
 * one. Wurmple -> Silcoon, Cascoon (not Beautifly, Dustox).
 */
export function nextEvolutions(name: string): string[] {
  const all = evolutionOptions(name);
  const later = new Set(all.flatMap((n) => evolutionOptions(n)));
  return all.filter((n) => !later.has(n));
}

/**
 * The stage before `current` in the original catch's line, or '' when that
 * is the original catch itself (so the row goes back to "not evolved").
 */
export function previousStage(original: string, current: string): string {
  if (!current.trim()) return '';
  const target = current.trim().toLowerCase();
  const stages = [original, ...evolutionOptions(original)];
  const parent = stages.find((s) => nextEvolutions(s).some((n) => n.toLowerCase() === target));
  if (!parent || parent.trim().toLowerCase() === original.trim().toLowerCase()) return '';
  return parent;
}

/** True when a typed current form isn't one of the original catch's evolutions. */
export function isUnexpectedForm(original: string, currentForm: string): boolean {
  if (!currentForm.trim()) return false;
  const options = evolutionOptions(original).map((n) => n.toLowerCase());
  return !options.includes(currentForm.trim().toLowerCase());
}

/**
 * The key for the duplicate check: the evolution line of the original catch.
 * Names not in the Pokédex fall back to the typed name, so two identical
 * unknown names still clash.
 */
export function duplicateKey(name: string): string | null {
  if (!name.trim()) return null;
  return findPokemon(name)?.evolutionLine ?? `?${name.trim().toLowerCase()}`;
}

export function isDuplicate(a: string, b: string): boolean {
  const ka = duplicateKey(a);
  return ka !== null && ka === duplicateKey(b);
}

/**
 * For each location whose catch clashes with another, the other locations it
 * clashes with. Uses the original catch, not the current form. Failed
 * encounters aren't catches, so they're left out.
 */
export function findDuplicates(
  encounters: Record<string, Encounter>,
  locations: Location[],
): Record<string, string[]> {
  const byKey = new Map<string, string[]>();
  for (const loc of locations) {
    const enc = encounters[loc.id];
    if (!enc || enc.status === 'Failed') continue;
    const key = duplicateKey(enc.pokemon);
    if (!key) continue;
    byKey.set(key, [...(byKey.get(key) ?? []), loc.id]);
  }
  const result: Record<string, string[]> = {};
  for (const ids of byKey.values()) {
    if (ids.length < 2) continue;
    for (const id of ids) result[id] = ids.filter((other) => other !== id);
  }
  return result;
}
