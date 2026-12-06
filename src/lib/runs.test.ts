import { describe, expect, it } from 'vitest';
import { LOCATIONS, locationId } from './data';
import {
  clearEncounter,
  hasEntry,
  MAX_PARTY,
  addCustomLocation,
  createRun,
  emptyEncounter,
  getEncounter,
  exportRun,
  importRunFile,
  runLocations,
  statusCounts,
  toggleParty,
  updateEncounter,
} from './runs';

describe('location IDs', () => {
  it('match every ID in both location files', () => {
    for (const locs of Object.values(LOCATIONS)) {
      for (const l of locs) expect(locationId(l.region, l.name)).toBe(l.id);
    }
  });
});

describe('party rules', () => {
  const ids = LOCATIONS['emerald-randolocke'].slice(0, 8).map((l) => l.id);
  const withCatches = () =>
    ids.reduce((run, id) => updateEncounter(run, id, { pokemon: 'Zubat', status: 'Alive' }), createRun('emerald-randolocke', 'Test'));

  it('only Alive Pokémon can join', () => {
    let run = updateEncounter(createRun('emerald-randolocke', 'Test'), ids[0], { pokemon: 'Zubat', status: 'Boxed' });
    run = toggleParty(run, ids[0]);
    expect(run.party).toEqual([]);
  });

  it('caps the party at six', () => {
    let run = withCatches();
    for (const id of ids) run = toggleParty(run, id);
    expect(run.party).toEqual(ids.slice(0, MAX_PARTY));
  });

  it('dying removes a Pokémon from the party', () => {
    let run = toggleParty(withCatches(), ids[0]);
    run = updateEncounter(run, ids[0], { status: 'Dead' });
    expect(run.party).toEqual([]);
  });

  it('counts statuses', () => {
    let run = withCatches();
    run = updateEncounter(run, ids[0], { status: 'Dead' });
    run = updateEncounter(run, ids[1], { status: 'Boxed' });
    expect(statusCounts(run)).toEqual({ Alive: 6, Boxed: 1, Dead: 1, Failed: 0 });
  });
});

describe('custom locations', () => {
  it('go at the end of their region and never reuse an existing ID', () => {
    let run = createRun('infinite-fusion', 'Test');
    run = addCustomLocation(run, 'Kanto', 'Route 1', 'second spot');
    const custom = run.customLocations[0];
    expect(custom.id).not.toBe('kanto_route-1');
    const kanto = runLocations(run).filter((l) => l.region === 'Kanto');
    expect(kanto[kanto.length - 1].id).toBe(custom.id);
  });
});

describe('export and import', () => {
  it('round-trips a run (including custom locations) under a new ID', () => {
    let run = createRun('infinite-fusion', 'Round trip');
    run = addCustomLocation(run, 'Johto', 'My spot', '');
    run = updateEncounter(run, 'kanto_route-1', { pokemon: 'Pikachu', body: 'Gengar', status: 'Alive' });
    const back = importRunFile(exportRun(run));
    expect(back.id).not.toBe(run.id);
    expect(back.encounters).toEqual(run.encounters);
    expect(back.customLocations[0].order).toBe(Infinity);
    expect(runLocations(back).some((l) => l.name === 'My spot')).toBe(true);
  });

  it('imports the old Infinite Fusion tracker page save', () => {
    const legacy = {
      v: 1,
      e: {
        'kanto_route-1': { h: 'Pikachu', b: 'Gengar', k: 'Sparky', s: 'Alive', o: '', p: true },
        'kanto_route-2': { h: 'Rattata', s: 'Dead', p: true },
      },
      custom: [{ id: 'c_abc123', r: 'Johto', n: 'My spot', note: 'Added by you', custom: true }],
    };
    const run = importRunFile(JSON.stringify(legacy));
    expect(run.gameId).toBe('infinite-fusion');
    expect(run.encounters['kanto_route-1']).toMatchObject({ pokemon: 'Pikachu', body: 'Gengar', nickname: 'Sparky', status: 'Alive' });
    // Dead Pokémon can't stay in the party, even if the old save said so.
    expect(run.party).toEqual(['kanto_route-1']);
    expect(run.customLocations[0]).toMatchObject({ id: 'c_abc123', name: 'My spot', region: 'Johto' });
  });

  it('rejects files that are neither format', () => {
    expect(() => importRunFile('not json')).toThrow(/valid JSON/);
    expect(() => importRunFile('{"hello": 1}')).toThrow(/isn't a Nuzlocke Tracker run/);
  });
});

describe('clearing a row', () => {
  it('wipes the encounter and takes it out of the party, keeping other rows', () => {
    let run = createRun('emerald-randolocke', 'Test');
    const [a, b] = LOCATIONS['emerald-randolocke'].map((l) => l.id);
    run = updateEncounter(run, a, { pokemon: 'Mudkip', currentForm: 'Marshtomp', status: 'Alive' });
    run = updateEncounter(run, b, { pokemon: 'Zigzagoon', status: 'Alive' });
    run = toggleParty(toggleParty(run, a), b);
    expect(hasEntry(run, a)).toBe(true);

    const cleared = clearEncounter(run, a);
    expect(hasEntry(cleared, a)).toBe(false);
    expect(getEncounter(cleared, a)).toEqual(emptyEncounter());
    expect(cleared.party).toEqual([b]);
    expect(getEncounter(cleared, b).pokemon).toBe('Zigzagoon');
    // The original run isn't changed.
    expect(run.party).toEqual([a, b]);
  });

  it('a row with only blanks counts as empty', () => {
    const run = createRun('emerald-randolocke', 'Test');
    const id = LOCATIONS['emerald-randolocke'][0].id;
    expect(hasEntry(run, id)).toBe(false);
    expect(hasEntry(updateEncounter(run, id, { pokemon: '  ' }), id)).toBe(false);
  });
});
