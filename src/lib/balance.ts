// Swap suggestions: which party member to swap for a boxed Pokémon so the
// party's shared weaknesses are better balanced. Goes by types only.
import { multiplier, type Typing } from './battle';
import { POKEDEX, TYPES } from './data';

export interface Member {
  /** Encounter id (or any unique key). */
  id: string;
  name: string;
  typing: Typing;
}

export interface WeakChange {
  type: string;
  /** Party members weak to it before and after the swap. */
  from: number;
  to: number;
}

export interface Swap {
  out: Member;
  in: Member;
  /** How much better the balance gets (higher is better). */
  gain: number;
  /** Types where the number of weak members changes to or from 2+, improvements first. */
  changes: WeakChange[];
}

/** Cost of n members sharing one weakness: one is fine, two is a concern, three or more is a real problem. */
const SHARED = [0, 0.5, 3, 9, 16, 25, 36];

function weakCounts(party: Typing[]): Record<string, { weak: number; quad: number; resist: number }> {
  const out: Record<string, { weak: number; quad: number; resist: number }> = {};
  for (const t of TYPES) {
    let weak = 0;
    let quad = 0;
    let resist = 0;
    for (const m of party) {
      const x = multiplier(t, m.type1, m.type2);
      if (x >= 2) weak++;
      if (x >= 4) quad++;
      if (x < 1) resist++;
    }
    out[t] = { weak, quad, resist };
  }
  return out;
}

/**
 * How unbalanced a party is (lower is better): mostly shared weaknesses, then
 * 4× weaknesses, weaknesses nobody can switch in on, and attacking types
 * nobody in the party hits for 2×.
 */
export function balanceScore(party: Typing[]): number {
  let score = 0;
  for (const { weak, quad, resist } of Object.values(weakCounts(party))) {
    score += SHARED[Math.min(weak, SHARED.length - 1)] + quad * 0.75;
    if (weak > 0 && resist === 0) score += 1;
  }
  for (const defending of TYPES) {
    const covered = party.some((m) => multiplier(m.type1, defending, null) >= 2 || (!!m.type2 && multiplier(m.type2, defending, null) >= 2));
    if (!covered) score += 0.25;
  }
  return score;
}

function changesBetween(before: Typing[], after: Typing[]): WeakChange[] {
  const a = weakCounts(before);
  const b = weakCounts(after);
  return TYPES.filter((t) => a[t].weak !== b[t].weak && Math.max(a[t].weak, b[t].weak) >= 2)
    .map((t) => ({ type: t, from: a[t].weak, to: b[t].weak }))
    .sort((x, y) => x.to - x.from - (y.to - y.from) || y.from - x.from);
}

/** Smallest improvement worth suggesting. */
const MIN_GAIN = 1;

/** The best swaps of one party member for one boxed Pokémon, best first. */
export function suggestSwaps(party: Member[], box: Member[], max = 3): Swap[] {
  if (party.length < 2) return [];
  const before = party.map((m) => m.typing);
  const base = balanceScore(before);
  const swaps: Swap[] = [];
  for (let i = 0; i < party.length; i++) {
    for (const candidate of box) {
      const after = before.map((t, j) => (j === i ? candidate.typing : t));
      const gain = base - balanceScore(after);
      if (gain >= MIN_GAIN) swaps.push({ out: party[i], in: candidate, gain, changes: changesBetween(before, after) });
    }
  }
  swaps.sort((x, y) => y.gain - x.gain);
  // Don't fill the list with the same Pokémon coming in for different members.
  const seen = new Set<string>();
  return swaps.filter((s) => !seen.has(s.in.id) && seen.add(s.in.id)).slice(0, max);
}

export interface IdealSwap {
  out: Member;
  type1: string;
  type2: string | null;
  /** A Pokémon with these types (normal forms), as an example. */
  example: string;
  gain: number;
  changes: WeakChange[];
}

/** Every type combination that some Pokémon has, with one example each. */
const EXISTING = (() => {
  const map = new Map<string, Typing>();
  for (const p of POKEDEX) {
    if (p.form) continue;
    const key = [p.type1, p.type2 ?? ''].sort().join('/');
    if (!map.has(key)) map.set(key, { name: p.name, type1: p.type1, type2: p.type2 });
  }
  return [...map.values()];
})();

/** When nothing in the box helps: the type combinations that would balance the party best. */
export function idealSwaps(party: Member[], max = 3): IdealSwap[] {
  if (party.length < 2) return [];
  const before = party.map((m) => m.typing);
  const base = balanceScore(before);
  const best: IdealSwap[] = [];
  for (const typing of EXISTING) {
    let top: IdealSwap | null = null;
    for (let i = 0; i < party.length; i++) {
      const after = before.map((t, j) => (j === i ? typing : t));
      const gain = base - balanceScore(after);
      if (gain >= MIN_GAIN && (!top || gain > top.gain)) {
        top = { out: party[i], type1: typing.type1, type2: typing.type2, example: typing.name, gain, changes: changesBetween(before, after) };
      }
    }
    if (top) best.push(top);
  }
  return best.sort((x, y) => y.gain - x.gain).slice(0, max);
}
