export type GameId = 'emerald-randolocke' | 'infinite-fusion';

export interface PokedexEntry {
  id: number;
  name: string;
  species: string;
  form: string | null;
  evolutionLine: string;
  type1: string;
  type2: string | null;
  evolvesInto: string[];
  /** PokéAPI pokemon id: the dex number for species, 10000+ for forms. */
  spriteId: number;
}

export type LocationKind = 'wild' | 'water' | 'gift' | 'custom';

export interface Location {
  id: string;
  order: number;
  name: string;
  region: string;
  kind: LocationKind;
  note: string | null;
  custom?: boolean;
}

export interface GameInfo {
  id: GameId;
  name: string;
  baseGame: string;
  platform: string;
  download?: string;
  fusions: boolean;
  trackTypes: boolean;
  features: string[];
  knownIssues?: string[];
}

export const STATUSES = ['Alive', 'Boxed', 'Dead', 'Failed'] as const;
export type Status = (typeof STATUSES)[number];

/** One row of the tracker, keyed by location ID in Run.encounters. */
export interface Encounter {
  /** Original catch (Emerald) or head (Infinite Fusion). */
  pokemon: string;
  /** Fused partner (Infinite Fusion only). */
  body: string;
  /** Current evolution; blank until it evolves (Emerald only). */
  currentForm: string;
  nickname: string;
  status: Status | '';
  ability: string;
  notes: string;
}

export interface Run {
  id: string;
  name: string;
  gameId: GameId;
  createdAt: string;
  updatedAt: string;
  encounters: Record<string, Encounter>;
  /** Location IDs of party members, in order. At most six, Alive only. */
  party: string[];
  customLocations: Location[];
}
