import { describe, expect, it } from 'vitest';
import { LOCATIONS } from './data';
import { boxMons, monName, monStats, sortBox, toggleTeam } from './party';
import { MAX_PARTY, createRun, getEncounter, updateEncounter } from './runs';
import formStats from '../../data/form-stats.json';
import speciesDetails from '../../data/species-details.json';
import { baseStatsOf, type DetailsTable } from './speciesDetails';

const ids = LOCATIONS['emerald-randolocke'].slice(0, 9).map((l) => l.id);

describe('the box', () => {
  it('holds Alive and Boxed catches in location order, not Dead, Failed or empty rows', () => {
    let run = createRun('emerald-randolocke', 'Box');
    run = updateEncounter(run, ids[0], { pokemon: 'Zubat', status: 'Alive' });
    run = updateEncounter(run, ids[1], { pokemon: 'Ralts', status: 'Dead' });
    run = updateEncounter(run, ids[2], { pokemon: 'Wingull', status: 'Boxed' });
    run = updateEncounter(run, ids[3], { pokemon: 'Poochyena', status: 'Failed' });
    run = updateEncounter(run, ids[4], { pokemon: '', status: 'Alive' });
    expect(boxMons(run).map((m) => m.enc.pokemon)).toEqual(['Zubat', 'Wingull']);
  });

  it('sorts by base stat total (unknown last) or name, keeping catch order by default', () => {
    let run = createRun('emerald-randolocke', 'Sort');
    for (const [i, mon] of ['Zubat', 'Abra', 'Missingno'].entries()) run = updateEncounter(run, ids[i], { pokemon: mon, status: 'Alive' });
    const details = { 41: { stats: [40, 45, 35, 30, 40, 55] }, 63: { stats: [25, 20, 15, 105, 55, 90] } } as DetailsTable;
    const names = (sort: 'caught' | 'total' | 'name') => sortBox(boxMons(run), sort, run, { details, forms: {} }).map((m) => m.enc.pokemon);
    expect(names('caught')).toEqual(['Zubat', 'Abra', 'Missingno']);
    expect(names('total')).toEqual(['Abra', 'Zubat', 'Missingno']);
    expect(names('name')).toEqual(['Abra', 'Missingno', 'Zubat']);
  });
});

describe('building the team from the box', () => {
  it('adds and removes, and sets a Boxed Pokémon to Alive as it joins', () => {
    let run = updateEncounter(createRun('emerald-randolocke', 'Team'), ids[0], { pokemon: 'Zubat', status: 'Boxed' });
    run = toggleTeam(run, ids[0]);
    expect(run.party).toEqual([ids[0]]);
    expect(getEncounter(run, ids[0]).status).toBe('Alive');
    run = toggleTeam(run, ids[0]);
    expect(run.party).toEqual([]);
  });

  it("doesn't change anything when the team is full", () => {
    let run = createRun('emerald-randolocke', 'Full');
    for (const id of ids) run = updateEncounter(run, id, { pokemon: 'Zubat', status: 'Boxed' });
    for (const id of ids.slice(0, MAX_PARTY)) run = toggleTeam(run, id);
    const full = toggleTeam(run, ids[MAX_PARTY]);
    expect(full).toBe(run);
    expect(getEncounter(full, ids[MAX_PARTY]).status).toBe('Boxed');
  });
});

describe('names and stats', () => {
  it('uses the nickname, or the fusion name with Infinite Fusion stats', () => {
    const em = createRun('emerald-randolocke', 'Names');
    expect(monName(em, { ...getEncounter(em, ids[0]), pokemon: 'Zubat', nickname: 'Bat' })).toBe('Bat');
    const fusion = createRun('infinite-fusion', 'Fusion');
    const enc = { ...getEncounter(fusion, 'x'), pokemon: 'Litwick', body: 'Smoochum' };
    expect(monName(fusion, enc)).toBe('Litchum');
    expect(monStats(fusion, enc, null)).toEqual([48, 30, 28, 71, 57, 49]);
  });
});

describe('alternate form stats', () => {
  const data = { details: speciesDetails as DetailsTable, forms: formStats as Record<string, number[]> };

  it('gives forms their own stats, which can differ from the normal form', () => {
    expect(baseStatsOf('Tauros (Paldean Combat)', data)).toEqual([75, 110, 105, 30, 70, 100]);
    expect(baseStatsOf('Tauros', data)).toEqual([75, 100, 95, 40, 70, 110]);
    expect(baseStatsOf('linoone (galarian)', data)).toEqual([78, 70, 61, 50, 61, 100]);
  });

  it('shows a current form on a box card', () => {
    let run = createRun('emerald-randolocke', 'Forms');
    run = updateEncounter(run, ids[0], { pokemon: 'Zigzagoon (Galarian)', currentForm: 'Obstagoon', status: 'Alive' });
    run = updateEncounter(run, ids[1], { pokemon: 'Rotom (Wash)', status: 'Alive' });
    const [a, b] = boxMons(run);
    expect(monStats(run, a.enc, data)).toEqual([93, 90, 101, 60, 81, 95]);
    expect(monStats(run, b.enc, data)).toEqual([50, 65, 107, 105, 107, 86]);
  });

  it('has stats for every form in the Pokédex', () => {
    expect(Object.keys(formStats).length).toBeGreaterThan(70);
    for (const v of Object.values(formStats)) expect(v).toHaveLength(6);
  });

  it('gives nothing for unknown names or before loading', () => {
    expect(baseStatsOf('Nope (Galarian)', data)).toBeNull();
    expect(baseStatsOf('Tauros', null)).toBeNull();
  });
});
