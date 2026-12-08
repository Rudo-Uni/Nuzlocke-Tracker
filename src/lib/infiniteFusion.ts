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
  /** The game's name parts: a fusion is named head prefix + body suffix ("Lit" + "chum"). */
  prefix: string;
  suffix: string;
  /**
   * The game's own base stats (HP, Attack, Defense, Sp. Atk, Sp. Def, Speed), from
   * its species data (scripts/build_if_game_data.py). Some differ from the main series.
   * Missing for the few wiki entries the installed game doesn't have.
   */
  stats?: number[];
  /** What it evolves into next in the game, and how (the game's own methods). */
  evolutions?: IFEvolution[];
}

export interface IFEvolution {
  to: string;
  /** Ways to evolve, in plain English; any one of them works ("Level 40", "Use Linking Cord"). */
  how: string[];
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

/**
 * A fusion's name, the way the game makes it (FusedSpecies.rb, calculate_name):
 * the head's prefix + the body's suffix, dropping a doubled letter where they
 * meet ("Pidg" + "geot" -> "Pidgeot"), and capitalising the suffix after a
 * space ("Mr. " + "chu" -> "Mr. Chu"). Litwick + Smoochum -> "Litchum".
 * Unfused: the Pokémon's own name. Empty if a name isn't in the game's dex.
 */
export function fusionName(head: string, body: string): string {
  const h = findIF(head);
  if (!h) return '';
  if (!body.trim()) return h.name;
  const b = findIF(body);
  if (!b) return '';
  let prefix = h.prefix;
  let suffix = b.suffix;
  if (prefix && prefix.at(-1) === suffix[0]) prefix = prefix.slice(0, -1);
  // Ruby's capitalize: first letter upper case, the rest lower case.
  if (prefix.endsWith(' ')) suffix = suffix.charAt(0).toUpperCase() + suffix.slice(1).toLowerCase();
  return prefix + suffix;
}

/** Base stats of a Pokémon in Infinite Fusion (the game's own numbers), if known. */
export function ifStats(name: string): number[] | null {
  return findIF(name)?.stats ?? null;
}

// Which part leads each stat, as in the game (FusedSpecies.rb, calculate_base_stats):
// the head leads HP, Sp. Atk and Sp. Def; the body leads Attack, Defense and Speed.
const HEAD_LEADS = [true, false, false, true, true, false];

/**
 * A fusion's base stats, worked out the way the game does (FusedSpecies.rb,
 * calculate_fused_stats): two thirds of the leading part's stat plus a third of
 * the other's, each rounded down. Unfused: the Pokémon's own stats.
 * Null if either part's stats aren't known.
 */
export function fusionStats(head: string, body: string): number[] | null {
  const h = ifStats(head);
  if (!h) return null;
  if (!body.trim()) return h;
  const b = ifStats(body);
  if (!b) return null;
  return h.map((hv, i) => {
    const [lead, other] = HEAD_LEADS[i] ? [hv, b[i]] : [b[i], hv];
    return Math.floor((2 * lead) / 3) + Math.floor(other / 3);
  });
}

/**
 * What a head or body can evolve into next in Infinite Fusion, from the game's
 * own evolution data (it differs from the main series: Haunter evolves at level
 * 40 or with a Linking Cord, Eevee uses stones). Empty if it doesn't evolve.
 */
export function ifNextEvolutions(name: string): IFEvolution[] {
  return findIF(name)?.evolutions ?? [];
}
