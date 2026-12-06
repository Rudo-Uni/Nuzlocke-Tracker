// Base stats and evolutions for the Pokédex page (built by scripts/build_species_details.py).
// The file is only downloaded when the Pokédex page is opened.
import { POKEDEX } from './data';
import type { PokedexEntry } from './types';

export interface Evolution {
  /** National dex number it evolves into. */
  to: number;
  /** Ways to evolve, in plain English; any one of them works. */
  how: string[];
}

export interface SpeciesDetails {
  /** HP, Attack, Defense, Sp. Atk, Sp. Def, Speed. */
  stats: number[];
  evolutions?: Evolution[];
}

export type DetailsTable = Record<string, SpeciesDetails>;

export const STAT_NAMES = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];

/** Normal forms only, in dex order. */
export const SPECIES: PokedexEntry[] = POKEDEX.filter((p) => !p.form);
const byId = new Map(SPECIES.map((p) => [p.id, p]));
const byName = new Map(SPECIES.map((p) => [p.name.toLowerCase(), p]));

export const speciesById = (id: number) => byId.get(id);

/** A species by name (ignores case and surrounding spaces); normal forms only. */
export function findSpecies(name: string): PokedexEntry | undefined {
  return byName.get(name.trim().toLowerCase());
}

let loading: Promise<DetailsTable> | null = null;
export function loadDetails(): Promise<DetailsTable> {
  loading ??= import('../../data/species-details.json').then((m) => m.default as DetailsTable);
  return loading;
}

/** One Pokémon in an evolution family, with what it evolves into. */
export interface FamilyNode {
  id: number;
  /** How it evolves from its parent (empty for the first stage). */
  how: string[];
  next: FamilyNode[];
}

/** The whole evolution family of a species, starting from its first stage. */
export function evolutionFamily(id: number, table: DetailsTable): FamilyNode {
  const parent = new Map<number, number>();
  for (const [from, d] of Object.entries(table)) for (const e of d.evolutions ?? []) parent.set(e.to, Number(from));
  let root = id;
  const seen = new Set<number>();
  while (parent.has(root) && !seen.has(root)) {
    seen.add(root);
    root = parent.get(root)!;
  }
  const build = (n: number, how: string[]): FamilyNode => ({
    id: n,
    how,
    next: (table[n]?.evolutions ?? []).map((e) => build(e.to, e.how)),
  });
  return build(root, []);
}
