import { describe, expect, it } from 'vitest';
import expected from '../../tests/expected-results.json';
import { attackOf, avoidFor, typingOf, fusionTyping, matchup, matchupOf, partyWeakness, partyWeaknessFor, sendIn, sendInFor, weaknessLevel } from './battle';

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

describe('Infinite Fusion typing', () => {
  const types = (head: string, body: string) => {
    const t = fusionTyping(head, body);
    return t && [t.type1, t.type2];
  };

  it("head's first type + body's second type", () => {
    // Litwick (Ghost/Fire) head, Smoochum (Ice/Psychic) body
    expect(types('Litwick', 'Smoochum')).toEqual(['Ghost', 'Psychic']);
    expect(fusionTyping('Litwick', 'Smoochum')?.name).toBe('Litwick/Smoochum');
  });

  it("single-type body gives its only type", () => {
    expect(types('Gengar', 'Pikachu')).toEqual(['Ghost', 'Electric']);
  });

  it('a Normal/Flying head counts as Flying', () => {
    expect(types('Pidgey', 'Charmander')).toEqual(['Flying', 'Fire']);
  });

  it("falls back to the body's first type instead of repeating the head's type", () => {
    // Gastly (Ghost/Poison) head, Sableye (Dark/Ghost) body: Ghost would repeat, so Dark
    expect(types('Gastly', 'Sableye')).toEqual(['Ghost', 'Dark']);
  });

  it('same type both ways gives a single type', () => {
    expect(types('Charmander', 'Vulpix')).toEqual(['Fire', null]);
  });

  it('no body means the head on its own', () => {
    expect(types('Bulbasaur', '  ')).toEqual(['Grass', 'Poison']);
  });

  it('unknown head or body gives null', () => {
    expect(fusionTyping('Krillia', 'Pikachu')).toBeNull();
    expect(fusionTyping('Pikachu', 'Krillia')).toBeNull();
  });

  it('battle maths works on a fusion', () => {
    const lit = fusionTyping('Litwick', 'Smoochum')!;
    // Ghost/Psychic: Ghost and Dark hit both types, so 4x; immune to Normal and Fighting
    expect(matchupOf(lit).weak4x.sort()).toEqual(['Dark', 'Ghost']);
    expect(matchupOf(lit).weak2x).toEqual([]);
    expect(matchupOf(lit).immune.sort()).toEqual(['Fighting', 'Normal']);
    // Gengar head + Pikachu body is Ghost/Electric; Pikachu alone is Electric.
    const party = [fusionTyping('Gengar', 'Pikachu')!, fusionTyping('Pikachu', '')!];
    expect(sendInFor(lit, party)).toEqual(['Gengar/Pikachu']);
    expect(partyWeaknessFor(party).Ground.weak).toBe(2);
  });
});

describe('what a Pokémon hits for', () => {
  it('a single type (Ice)', () => {
    const a = attackOf({ name: 'Glalie', type1: 'Ice', type2: null });
    expect(a.x2).toEqual(['Grass', 'Ground', 'Flying', 'Dragon']);
    expect(a.half).toEqual(['Fire', 'Water', 'Ice', 'Steel']);
    expect(a.none).toEqual([]);
  });

  it('two types: the better of the two counts', () => {
    // Ghost/Normal: Normal can't touch Ghost, but Ghost can; Ghost can't touch Normal, but Normal can.
    const a = attackOf({ name: 'x', type1: 'Ghost', type2: 'Normal' });
    expect(a.none).toEqual([]);
    expect(a.x2).toEqual(['Psychic', 'Ghost']);
    const gengar = attackOf({ name: 'Gengar', type1: 'Ghost', type2: 'Poison' });
    expect(gengar.x2).toEqual(['Grass', 'Psychic', 'Ghost', 'Fairy']);
    expect(gengar.none).toEqual([]);
    expect(attackOf({ name: 'Rattata', type1: 'Normal', type2: null }).none).toEqual(['Ghost']);
  });

  it('every type lands in exactly one group', () => {
    const a = attackOf({ name: 'x', type1: 'Fire', type2: 'Fighting' });
    expect(a.x2.length + a.x1.length + a.half.length + a.none.length).toBe(18);
  });
});

describe("don't send in", () => {
  const t = (name: string) => typingOf(name)!;
  it("party members the enemy's types hit for 2x or more, worst first", () => {
    const party = [t('Pikachu'), t('Bulbasaur'), t('Charizard'), t('Squirtle')];
    // Ice/Flying (Articuno): both its types hit Bulbasaur 2x; Charizard takes 1x from Ice.
    expect(avoidFor(t('Articuno'), party)).toEqual([{ name: 'Bulbasaur', worst: 2, types: ['Ice', 'Flying'] }]);
    // Rock/Ground (Golem): Charizard takes 4x from Rock; Pikachu 2x from Ground.
    expect(avoidFor(t('Golem'), party)).toEqual([
      { name: 'Charizard', worst: 4, types: ['Rock'] },
      { name: 'Pikachu', worst: 2, types: ['Ground'] },
    ]);
  });

  it('nobody when the enemy has no good hits', () => {
    expect(avoidFor(t('Rattata'), [t('Pikachu'), t('Gengar')])).toEqual([]);
  });

  it('works on fusions', () => {
    const lit = fusionTyping('Litwick', 'Smoochum')!; // Ghost/Psychic
    expect(avoidFor(lit, [fusionTyping('Gengar', 'Pikachu')!, fusionTyping('Machop', '')!]).map((a) => a.name)).toEqual([
      'Gengar/Pikachu',
      'Machop',
    ]);
  });
});
