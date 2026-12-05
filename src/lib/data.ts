import pokedexJson from '../../data/pokedex.json';
import typeChartJson from '../../data/type-chart.json';
import gamesJson from '../../data/games.json';
import emeraldJson from '../../data/emerald-randolocke-locations.json';
import fusionJson from '../../data/infinite-fusion-locations.json';
import type { GameId, GameInfo, Location, PokedexEntry } from './types';

export const POKEDEX = pokedexJson as PokedexEntry[];
export const TYPES: string[] = typeChartJson.types;
export const CHART = typeChartJson.chart as Record<string, Record<string, number>>;
export const GAMES = gamesJson.games as GameInfo[];

export const LOCATIONS: Record<GameId, Location[]> = {
  'emerald-randolocke': emeraldJson.locations as Location[],
  'infinite-fusion': fusionJson.locations as Location[],
};

export const REGIONS: Record<GameId, string[]> = {
  'emerald-randolocke': [emeraldJson.region],
  'infinite-fusion': fusionJson.regions,
};

export function getGame(id: GameId): GameInfo {
  const game = GAMES.find((g) => g.id === id);
  if (!game) throw new Error(`Unknown game: ${id}`);
  return game;
}

// `name` is the unique key (dex numbers are shared by forms). Lookups ignore
// case and surrounding spaces, since names are typed by hand.
const byName = new Map(POKEDEX.map((p) => [p.name.toLowerCase(), p]));

export function findPokemon(name: string | null | undefined): PokedexEntry | undefined {
  if (!name) return undefined;
  return byName.get(name.trim().toLowerCase());
}

// Pixel sprites from PokéAPI's sprite repository. Every Pokédex entry
// (all 1,025 species and 77 forms) has one there.
export const SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

/** Sprite image address for a Pokémon, or undefined if the name isn't in the Pokédex. */
export function spriteUrl(name: string | null | undefined): string | undefined {
  const mon = findPokemon(name);
  return mon ? `${SPRITE_BASE}${mon.spriteId}.png` : undefined;
}

/** Every Pokédex name, for the searchable picker. */
export const ALL_NAMES = POKEDEX.map((p) => p.name);

/** Species names only (no forms), for Infinite Fusion's free-text suggestions. */
export const SPECIES_NAMES = [...new Set(POKEDEX.map((p) => p.species))];

/**
 * Location ID rule from the data pack: lowercase, every run of
 * non-alphanumeric characters becomes "-", leading/trailing "-" trimmed.
 */
export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function locationId(region: string, name: string): string {
  return `${slug(region)}_${slug(name)}`;
}
