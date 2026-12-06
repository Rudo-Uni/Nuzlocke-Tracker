import abilitiesJson from '../../data/abilities.json';
import naturesJson from '../../data/natures.json';

/** An ability (built by scripts/build_lookups.py from PokeAPI). */
export interface Ability {
  name: string;
  /** Generation it was introduced in. */
  gen: number;
  /** What it does, in plain English (current games). */
  effect: string;
}

export interface Nature {
  name: string;
  /** Raised stat (+10%), or null for a neutral nature. */
  up: string | null;
  /** Lowered stat (-10%), or null for a neutral nature. */
  down: string | null;
  /** Neutral natures: the stat whose square they sit on in the usual grid (Hardy = Attack). */
  neutral?: string;
}

export const ABILITIES = abilitiesJson as Ability[];
export const NATURES = naturesJson as Nature[];

/** Stats natures change, in the usual order. */
export const NATURE_STATS = ['Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Abilities matching a search: names first (exact, then starting with, then
 * containing), then abilities whose description mentions it ("paralyze" finds
 * Static).
 */
export function searchAbilities(query: string): Ability[] {
  const q = norm(query);
  const words = query.toLowerCase().trim();
  if (!q) return [];
  const rank = (a: Ability): number => {
    const n = norm(a.name);
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    if (n.includes(q)) return 2;
    if (words.length >= 3 && a.effect.toLowerCase().includes(words)) return 3;
    return -1;
  };
  return ABILITIES
    .map((a) => [rank(a), a] as const)
    .filter(([r]) => r >= 0)
    .sort((x, y) => x[0] - y[0] || x[1].name.localeCompare(y[1].name))
    .map(([, a]) => a);
}

/** The nature that raises `up` and lowers `down` (same stat twice = the neutral one). */
export function natureFor(up: string, down: string): Nature | undefined {
  if (up === down) return NATURES.find((n) => n.neutral === up);
  return NATURES.find((n) => n.up === up && n.down === down);
}

/** Natures whose name starts with the search ("ada" -> Adamant). */
export function searchNatures(query: string): Nature[] {
  const q = norm(query);
  return q ? NATURES.filter((n) => norm(n.name).startsWith(q)) : [];
}
