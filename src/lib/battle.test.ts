import { describe, expect, it } from 'vitest';
import expected from '../../tests/expected-results.json';
import { matchup, partyWeakness, sendIn, weaknessLevel } from './battle';

describe('enemy matchups (expected-results.json)', () => {
  for (const [name, want] of Object.entries(expected.matchups)) {
    it(name, () => {
      const got = matchup(name);
      expect(got).not.toBeNull();
      expect({
        type1: got!.type1,
        type2: got!.type2,
        weak4x: got!.weak4x,
        weak2x: got!.weak2x,
        resists: got!.resists,
        immune: got!.immune,
      }).toEqual({
        type1: want.type1,
        type2: want.type2 ?? null,
        weak4x: want.weak4x,
        weak2x: want.weak2x,
        resists: want.resists,
        immune: want.immune,
      });
    });
  }

  it('unknown Pokémon gives no matchup', () => {
    expect(matchup(expected.unknownPokemon.input)).toBeNull();
  });

  it('lookups ignore case and spaces', () => {
    expect(matchup('  gyarados ')?.weak4x).toEqual(['Electric']);
  });
});

describe('send in', () => {
  for (const [enemy, want] of Object.entries(expected.sendIn.expected)) {
    it(enemy, () => {
      expect(sendIn(enemy, expected.sendIn.party)).toEqual(want);
    });
  }

  it('unknown enemy suggests nobody', () => {
    expect(sendIn('Krillia', expected.sendIn.party)).toEqual([]);
  });
});

describe('party weakness check', () => {
  const got = partyWeakness(expected.partyWeaknessCheck.party);
  for (const [type, want] of Object.entries(expected.partyWeaknessCheck.expected)) {
    it(type, () => {
      expect(got[type]).toEqual({ weak: want.weak, resistOrImmune: want.resist_or_immune });
    });
  }

  it('highlight levels', () => {
    expect(weaknessLevel(1)).toBeNull();
    expect(weaknessLevel(2)).toBe('orange');
    expect(weaknessLevel(3)).toBe('red');
    expect(weaknessLevel(5)).toBe('red');
  });
});
