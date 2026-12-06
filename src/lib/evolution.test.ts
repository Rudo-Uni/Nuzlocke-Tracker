import { describe, expect, it } from 'vitest';
import expected from '../../tests/expected-results.json';
import { LOCATIONS, POKEDEX, SPRITE_BASE, spriteUrl } from './data';
import {
  duplicateKey,
  evolutionOptions,
  findDuplicates,
  isDuplicate,
  isUnexpectedForm,
  nextEvolutions,
  previousStage,
} from './evolution';
import { emptyEncounter } from './runs';

describe('evolution options (expected-results.json)', () => {
  for (const [name, want] of Object.entries(expected.evolutionOptions)) {
    it(name, () => expect(evolutionOptions(name)).toEqual(want));
  }
});

describe('duplicate check (expected-results.json)', () => {
  for (const c of expected.duplicateCheck.cases) {
    it(`${c.a} vs ${c.b}`, () => {
      expect(isDuplicate(c.a, c.b)).toBe(c.duplicate);
      if (c.duplicate) expect(duplicateKey(c.a)).toBe(c.line);
    });
  }
});

describe('whole Pokédex sanity (catches shifted-row bugs like the Pawmi one)', () => {
  const names = new Set(POKEDEX.map((p) => p.name));

  it('every name is unique', () => {
    expect(names.size).toBe(POKEDEX.length);
  });

  it('every entry has its own sprite: species use their dex number, forms a 10000+ id', () => {
    const ids = POKEDEX.map((p) => p.spriteId);
    expect(new Set(ids).size).toBe(POKEDEX.length);
    for (const p of POKEDEX) {
      if (p.form) expect(p.spriteId, p.name).toBeGreaterThan(10000);
      else expect(p.spriteId, p.name).toBe(p.id);
    }
    expect(spriteUrl('Vulpix (Alolan)')).toBe(`${SPRITE_BASE}10103.png`);
    expect(spriteUrl('Krillia')).toBeUndefined();
  });

  it('every evolution target exists and shares the evolution line', () => {
    const byName = new Map(POKEDEX.map((p) => [p.name, p]));
    for (const mon of POKEDEX) {
      for (const target of mon.evolvesInto) {
        expect(byName.has(target), `${mon.name} -> ${target}`).toBe(true);
        expect(byName.get(target)!.evolutionLine, `${mon.name} -> ${target}`).toBe(mon.evolutionLine);
      }
    }
  });
});

describe('next evolution (Evolve button)', () => {
  const cases: Record<string, string[]> = {
    Wurmple: ['Silcoon', 'Cascoon'],
    Silcoon: ['Beautifly'],
    Pichu: ['Pikachu'],
    Pikachu: ['Raichu', 'Raichu (Alolan)'],
    Eevee: ['Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon', 'Sylveon'],
    'Mime Jr.': ['Mr. Mime', 'Mr. Mime (Galarian)'],
    'Mr. Mime (Galarian)': ['Mr. Rime'],
    Goomy: ['Sliggoo', 'Sliggoo (Hisuian)'],
    Cyndaquil: ['Quilava'],
    Quilava: ['Typhlosion', 'Typhlosion (Hisuian)'],
    'Meowth (Galarian)': ['Perrserker'],
    Kecleon: [],
  };
  for (const [name, want] of Object.entries(cases)) {
    it(name, () => expect(nextEvolutions(name)).toEqual(want));
  }

  it('stepping through next evolutions reaches exactly the full evolvesInto list, for every entry', () => {
    for (const mon of POKEDEX) {
      const reached = new Set<string>();
      const queue = nextEvolutions(mon.name);
      while (queue.length) {
        const n = queue.shift()!;
        if (reached.has(n)) continue;
        reached.add(n);
        queue.push(...nextEvolutions(n));
      }
      expect([...reached].sort(), mon.name).toEqual([...mon.evolvesInto].sort());
    }
  });

  it('undo goes back one stage, then to the original catch', () => {
    expect(previousStage('Wurmple', 'Beautifly')).toBe('Silcoon');
    expect(previousStage('Wurmple', 'Silcoon')).toBe('');
    expect(previousStage('Pichu', 'Raichu (Alolan)')).toBe('Pikachu');
    expect(previousStage('Mudkip', '')).toBe('');
  });
});

describe('current form warning', () => {
  it('blank is fine', () => expect(isUnexpectedForm('Pikachu', '')).toBe(false));
  it('a listed evolution is fine', () => expect(isUnexpectedForm('Pikachu', 'raichu (alolan)')).toBe(false));
  it('anything else warns', () => expect(isUnexpectedForm('Pikachu', 'Gengar')).toBe(true));
});

describe('findDuplicates', () => {
  const locs = LOCATIONS['emerald-randolocke'].slice(0, 4);
  const enc = (pokemon: string, status: '' | 'Alive' | 'Failed' = 'Alive') => ({ ...emptyEncounter(), pokemon, status });

  it('flags clashing lines both ways and ignores failed encounters', () => {
    const dupes = findDuplicates(
      {
        [locs[0].id]: enc('Pichu'),
        [locs[1].id]: enc('Raichu (Alolan)'),
        [locs[2].id]: enc('Pikachu', 'Failed'),
        [locs[3].id]: enc('Lotad'),
      },
      locs,
    );
    expect(dupes).toEqual({ [locs[0].id]: [locs[1].id], [locs[1].id]: [locs[0].id] });
  });
});
