import { describe, expect, it } from 'vitest';
import { matchNames } from './NameInput';

const names = ['Pidgey', 'Pidgeotto', 'Pidgeot', 'Raichu', 'Raichu (Alolan)', 'Mr. Mime', 'Mime Jr.', 'Charizard'];

describe('name suggestions', () => {
  it('exact, then starts with, then word start, then contains', () => {
    expect(matchNames(names, 'pidgeot')).toEqual(['Pidgeot', 'Pidgeotto']);
    expect(matchNames(names, 'mime')).toEqual(['Mime Jr.', 'Mr. Mime']);
    expect(matchNames(names, 'alol')).toEqual(['Raichu (Alolan)']);
    expect(matchNames(names, 'zard')).toEqual(['Charizard']);
  });
  it('nothing for an empty search, and a limit', () => {
    expect(matchNames(names, '  ')).toEqual([]);
    expect(matchNames(names, 'i', 2)).toHaveLength(2);
  });
});
