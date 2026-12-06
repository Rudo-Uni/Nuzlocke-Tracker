import ifDexJson from '../../data/infinite-fusion-dex.json';
import { findPokemon } from './data';

/** One entry of Infinite Fusion's own Pokédex (built by scripts/build_if_dex.py). */
export interface IFDexEntry {
  /** The game's number: used for sprite sheets. Gen 1-2 match the national dex, later ones don't. */
  id: number;
  /** "Litwick", or "Oricorio (Pom-Pom Style)" for forms with their own number. */
  name: string;
  form: string | null;
  /** The game's own types; the order sometimes differs from the main series (Magnemite is Steel/Electric). */
  type1: string;
  type2: string | null;
}

export const IF_DEX = ifDexJson as IFDexEntry[];

/** Name without the form, e.g. "Oricorio (Pom-Pom Style)" -> "Oricorio". */
export function baseName(name: string): string {
  const i = name.lastIndexOf(' (');
  return i > 0 && name.trim().endsWith(')') ? name.slice(0, i) : name;
}

// Full names first; then a bare species name means its first form
// ("Oricorio" -> Baile Style, "Castform" -> normal Castform).
const byName = new Map<string, IFDexEntry>();
for (const e of IF_DEX) byName.set(e.name.toLowerCase(), e);
for (const e of IF_DEX) {
  const key = baseName(e.name).toLowerCase();
  if (!byName.has(key)) byName.set(key, e);
}

/** Look up a Pokémon in Infinite Fusion's dex (ignores case and surrounding spaces). */
export function findIF(name: string | null | undefined): IFDexEntry | undefined {
  if (!name) return undefined;
  return byName.get(name.trim().toLowerCase());
}

/** Suggestions for Infinite Fusion runs: the game's own roster, forms included. */
export const IF_NAMES = IF_DEX.map((e) => e.name);

/**
 * Name to use for the standard (PokéAPI) sprite: the name itself if the
 * tracker Pokédex knows it, otherwise the base species, so Infinite Fusion
 * forms like "Castform (Sunny)" still get a picture.
 */
export function plainSpriteName(name: string): string {
  return findPokemon(name) ? name : baseName(name.trim());
}
