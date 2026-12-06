import { describe, expect, it } from 'vitest';
import { fusionTyping, typingOf } from './battle';
import { balanceScore, idealSwaps, suggestSwaps } from './balance';

const m = (n: string) => ({ id: n, name: n, typing: typingOf(n)! });
const party = ['Sylveon', 'Pidgeot', 'Beedrill', 'Fearow', 'Blastoise', 'Venusaur'].map(m);
const changes = (s: { changes: { type: string; from: number; to: number }[] }) =>
  s.changes.map((c) => `${c.type} ${c.from}->${c.to}`);

describe('balance score', () => {
  it('shared weaknesses cost more than spread ones', () => {
    const doubled = ['Pidgeot', 'Fearow'].map((n) => typingOf(n)!);
    const mixed = ['Pidgeot', 'Steelix'].map((n) => typingOf(n)!);
    expect(balanceScore(doubled)).toBeGreaterThan(balanceScore(mixed));
  });
});

describe('swap suggestions', () => {
  it('swaps a Normal/Flying bird for an Electric type', () => {
    const box = ['Butterfree', 'Raichu', 'Golem'].map(m);
    const [best] = suggestSwaps(party, box);
    expect(best.out.name).toBe('Pidgeot');
    expect(best.in.name).toBe('Raichu');
    expect(changes(best)).toEqual(['Electric 3->2', 'Ice 3->2', 'Rock 3->2']);
  });

  it("nothing when no boxed Pokémon helps (Butterfree adds to the Flying problems)", () => {
    expect(suggestSwaps(party, [m('Butterfree')])).toEqual([]);
  });

  it('each boxed Pokémon is suggested once', () => {
    const ids = suggestSwaps(party, ['Raichu', 'Pikachu', 'Steelix'].map(m), 5).map((s) => s.in.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('works on fusions', () => {
    const fusion = { id: 'f', name: 'Steelchu', typing: fusionTyping('Steelix', 'Pikachu')! };
    expect(suggestSwaps(party, [fusion])[0]?.in.name).toBe('Steelchu');
  });

  it('nothing for a party of one', () => {
    expect(suggestSwaps([m('Pidgeot')], [m('Raichu')])).toEqual([]);
  });
});

describe('ideal types', () => {
  it('suggests type combinations that exist, with an example Pokémon', () => {
    const ideal = idealSwaps(party);
    expect(ideal.length).toBeGreaterThan(0);
    for (const s of ideal) {
      const t = typingOf(s.example)!;
      expect([t.type1, t.type2]).toEqual([s.type1, s.type2]);
    }
    expect(changes(ideal[0])).toContain('Electric 3->2');
  });
});
