import { LOCATIONS, REGIONS, locationId } from './data';
import { STATUSES, type Encounter, type GameId, type Location, type Run, type Status } from './types';

export const MAX_PARTY = 6;
const STORAGE_KEY = 'nuzlocke-tracker:v1';
const EXPORT_FORMAT = 'nuzlocke-tracker-run';

export interface Store {
  version: 1;
  runs: Run[];
  activeRunId: string | null;
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyEncounter(): Encounter {
  return { pokemon: '', body: '', currentForm: '', nickname: '', status: '', ability: '', notes: '' };
}

export function createRun(gameId: GameId, name: string, customLocations: Location[] = []): Run {
  const now = new Date().toISOString();
  return {
    id: newId('run'),
    name,
    gameId,
    createdAt: now,
    updatedAt: now,
    encounters: {},
    party: [],
    customLocations: customLocations.map((l) => ({ ...l })),
  };
}

/** The game's locations plus the run's own, grouped by region in story order. */
export function runLocations(run: Run): Location[] {
  const regions = REGIONS[run.gameId];
  const regionIndex = (r: string) => {
    const i = regions.indexOf(r);
    return i === -1 ? regions.length : i;
  };
  const all = [...LOCATIONS[run.gameId], ...run.customLocations];
  // Stable sort: custom locations (order Infinity) go to the end of their region.
  return all.sort((a, b) => regionIndex(a.region) - regionIndex(b.region) || a.order - b.order);
}

export function getEncounter(run: Run, id: string): Encounter {
  return run.encounters[id] ?? emptyEncounter();
}

/** Name used for the party, typing and battle help: current form if set, else the original catch. */
export function displayName(enc: Encounter): string {
  return enc.currentForm.trim() || enc.pokemon.trim();
}

function touch(run: Run, changes: Partial<Run>): Run {
  return { ...run, ...changes, updatedAt: new Date().toISOString() };
}

export function updateEncounter(run: Run, id: string, changes: Partial<Encounter>): Run {
  const enc = { ...getEncounter(run, id), ...changes };
  const encounters = { ...run.encounters, [id]: enc };
  // Only living Pokémon can be in the party: Dead, Failed or Boxed takes them out.
  const party = enc.status === 'Alive' ? run.party : run.party.filter((p) => p !== id);
  return touch(run, { encounters, party });
}

/** True if anything has been entered for this location. */
export function hasEntry(run: Run, id: string): boolean {
  const enc = run.encounters[id];
  return !!enc && Object.values(enc).some((v) => String(v).trim() !== '');
}

/** Wipe everything recorded at a location and take it out of the party. The location itself stays. */
export function clearEncounter(run: Run, id: string): Run {
  const encounters = { ...run.encounters };
  delete encounters[id];
  return touch(run, { encounters, party: run.party.filter((p) => p !== id) });
}

export function canJoinParty(run: Run, id: string): boolean {
  return getEncounter(run, id).status === 'Alive' && run.party.length < MAX_PARTY;
}

export function toggleParty(run: Run, id: string): Run {
  if (run.party.includes(id)) return touch(run, { party: run.party.filter((p) => p !== id) });
  if (!canJoinParty(run, id)) return run;
  return touch(run, { party: [...run.party, id] });
}

export function addCustomLocation(run: Run, region: string, name: string, note: string): Run {
  let id = locationId(region, name);
  // Never reuse an ID that already exists, so saved catches can't attach to the wrong row.
  if (runLocations(run).some((l) => l.id === id)) id = newId('c');
  const loc: Location = { id, order: Infinity, name, region, kind: 'custom', note: note || null, custom: true };
  return touch(run, { customLocations: [...run.customLocations, loc] });
}

export function removeCustomLocation(run: Run, id: string): Run {
  const encounters = { ...run.encounters };
  delete encounters[id];
  return touch(run, {
    customLocations: run.customLocations.filter((l) => l.id !== id),
    encounters,
    party: run.party.filter((p) => p !== id),
  });
}

export function statusCounts(run: Run): Record<Status, number> {
  const counts = { Alive: 0, Boxed: 0, Dead: 0, Failed: 0 };
  for (const enc of Object.values(run.encounters)) if (enc.status) counts[enc.status]++;
  return counts;
}

// ---------------------------------------------------------------------------
// Saving in the browser
// ---------------------------------------------------------------------------

export function emptyStore(): Store {
  return { version: 1, runs: [], activeRunId: null };
}

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Store;
    if (parsed?.version !== 1 || !Array.isArray(parsed.runs)) return emptyStore();
    return { ...parsed, runs: parsed.runs.map(normaliseRun) };
  } catch {
    return emptyStore();
  }
}

/** Returns false if the browser refused to save (private window, storage full). */
export function saveStore(store: Store): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

// JSON can't hold Infinity, so custom locations come back with order null.
function normaliseRun(run: Run): Run {
  return {
    ...run,
    party: run.party ?? [],
    encounters: run.encounters ?? {},
    customLocations: (run.customLocations ?? []).map((l) => ({ ...l, order: l.order ?? Infinity })),
  };
}

// ---------------------------------------------------------------------------
// Export / import
// ---------------------------------------------------------------------------

export function exportRun(run: Run): string {
  return JSON.stringify({ format: EXPORT_FORMAT, version: 1, run }, null, 2);
}

/** Old Infinite Fusion tracker page format: {v:1, e:{id:{h,b,k,s,o,p}}, custom:[{id,r,n,note}]}. */
interface LegacyFusionSave {
  v: number;
  e: Record<string, { h?: string; b?: string; k?: string; s?: string; o?: string; p?: boolean }>;
  custom?: { id: string; r: string; n: string; note?: string }[];
}

function asStatus(value: string | undefined): Status | '' {
  return (STATUSES as readonly string[]).includes(value ?? '') ? (value as Status) : '';
}

export function importLegacyFusion(data: LegacyFusionSave, name = 'Imported Infinite Fusion run'): Run {
  const run = createRun('infinite-fusion', name);
  run.customLocations = (data.custom ?? []).map((c) => ({
    id: c.id,
    order: Infinity,
    name: c.n,
    region: c.r,
    kind: 'custom',
    note: c.note ?? null,
    custom: true,
  }));
  for (const [id, e] of Object.entries(data.e ?? {})) {
    run.encounters[id] = {
      ...emptyEncounter(),
      pokemon: e.h ?? '',
      body: e.b ?? '',
      nickname: e.k ?? '',
      status: asStatus(e.s),
      notes: e.o ?? '',
    };
  }
  run.party = Object.entries(data.e ?? {})
    .filter(([id, e]) => e.p && run.encounters[id].status === 'Alive')
    .map(([id]) => id)
    .slice(0, MAX_PARTY);
  return run;
}

/** Reads an exported run or an old Infinite Fusion save. Throws with a readable message if it's neither. */
export function importRunFile(text: string): Run {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  const obj = data as Record<string, unknown>;
  if (obj?.format === EXPORT_FORMAT && obj.run) {
    const run = normaliseRun(obj.run as Run);
    if (!LOCATIONS[run.gameId]) throw new Error(`Unknown game in file: ${run.gameId}`);
    // A fresh ID so importing the same file twice gives two runs, not a clash.
    return { ...run, id: newId('run') };
  }
  if (obj?.v === 1 && typeof obj.e === 'object') return importLegacyFusion(obj as unknown as LegacyFusionSave);
  throw new Error("That file isn't a Nuzlocke Tracker run or an Infinite Fusion tracker save.");
}
