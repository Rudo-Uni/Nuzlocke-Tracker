import { describe, expect, it } from 'vitest';
import { ABILITIES, NATURES, NATURE_STATS, natureFor, searchAbilities, searchNatures } from './lookups';

describe('abilities', () => {
  it('has every main-series ability with a description', () => {
    expect(ABILITIES.length).toBeGreaterThan(300);
    for (const a of ABILITIES) {
      expect(a.effect.trim(), a.name).not.toBe('');
      expect(a.effect, a.name).not.toMatch(/\]\{|\$effect/); // PokeAPI link markup cleaned up
    }
  });

  it('finds by name: exact first, then starting with, then containing', () => {
    expect(searchAbilities('Levitate')[0].name).toBe('Levitate');
    expect(searchAbilities('intim')[0].name).toBe('Intimidate');
    expect(searchAbilities('speed boost')[0].name).toBe('Speed Boost');
    expect(searchAbilities('guard').map((a) => a.name)).toContain('Wonder Guard');
  });

  it('finds by what it does, after name matches', () => {
    const names = searchAbilities('paralyz').map((a) => a.name);
    expect(names).toContain('Static');
  });

  it('nothing for an empty or unknown search', () => {
    expect(searchAbilities('  ')).toEqual([]);
    expect(searchAbilities('zzzz')).toEqual([]);
  });

  it('newer abilities are included (both games use modern abilities)', () => {
    expect(searchAbilities('Protean')[0]).toMatchObject({ name: 'Protean', gen: 6 });
  });
});

describe('natures', () => {
  it('25 natures, 5 of them neutral', () => {
    expect(NATURES).toHaveLength(25);
    expect(NATURES.filter((n) => !n.up)).toHaveLength(5);
  });

  it('the grid: raised stat x lowered stat, each nature once', () => {
    expect(natureFor('Attack', 'Sp. Atk')?.name).toBe('Adamant');
    expect(natureFor('Speed', 'Sp. Atk')?.name).toBe('Jolly');
    expect(natureFor('Sp. Atk', 'Attack')?.name).toBe('Modest');
    expect(natureFor('Attack', 'Attack')?.name).toBe('Hardy');
    const all = NATURE_STATS.flatMap((up) => NATURE_STATS.map((down) => natureFor(up, down)?.name));
    expect(new Set(all).size).toBe(25);
  });

  it('search by name start', () => {
    expect(searchNatures('ada').map((n) => n.name)).toEqual(['Adamant']);
    expect(searchNatures('')).toEqual([]);
  });
});
