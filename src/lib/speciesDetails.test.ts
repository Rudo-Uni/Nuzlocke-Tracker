import { describe, expect, it } from 'vitest';
import detailsJson from '../../data/species-details.json';
import { SPECIES, evolutionFamily, findSpecies, speciesById, type DetailsTable, type FamilyNode } from './speciesDetails';

const table = detailsJson as DetailsTable;
const name = (id: number) => speciesById(id)?.name;
/** "Bulbasaur > Ivysaur (Level 16) > Venusaur (Level 32)" style outline of a family. */
function outline(node: FamilyNode): string[] {
  const self = `${name(node.id)}${node.how.length ? ` (${node.how.join(' / ')})` : ''}`;
  if (!node.next.length) return [self];
  return node.next.flatMap((n) => outline(n).map((rest) => `${self} > ${rest}`));
}

describe('species details', () => {
  it('every species has 6 base stats', () => {
    expect(SPECIES).toHaveLength(1025);
    for (const p of SPECIES) expect(table[p.id]?.stats, p.name).toHaveLength(6);
    expect(table[1].stats).toEqual([45, 49, 49, 65, 65, 45]); // Bulbasaur
  });

  it('finds normal forms by name, not alternate forms', () => {
    expect(findSpecies(' ralts ')?.id).toBe(280);
    expect(findSpecies('Raichu (Alolan)')).toBeUndefined();
  });
});

describe('evolution families', () => {
  it('starts from the first stage, whichever member you look up', () => {
    const fromIvysaur = outline(evolutionFamily(2, table));
    expect(fromIvysaur).toEqual(['Bulbasaur > Ivysaur (Level 16) > Venusaur (Level 32)']);
    expect(outline(evolutionFamily(3, table))).toEqual(fromIvysaur);
  });

  it('branches (Eevee has 8 evolutions)', () => {
    const eevee = evolutionFamily(133, table);
    expect(eevee.next).toHaveLength(8);
    expect(outline(eevee)).toContain('Eevee > Leafeon (Level up near a Moss Rock / Use Leaf Stone)');
  });

  it('describes the main kinds of evolution', () => {
    const lines = (id: number) => outline(evolutionFamily(id, table)).join('\n');
    expect(lines(95)).toContain('Steelix (Trade holding Metal Coat');
    expect(lines(25)).toContain('Raichu (Use Thunder Stone)');
    expect(lines(236)).toContain('Hitmontop (Level 20 with Attack equal to Defense)');
    expect(lines(133)).toContain('Umbreon (Level up with high friendship at night)');
    expect(lines(265)).toContain('Silcoon (Level 7 (50% chance');
    expect(lines(52)).toContain('Perrserker (Level 28 (only Galarian Meowth))');
  });

  it("a Pokémon that doesn't evolve is a family of one", () => {
    expect(evolutionFamily(128, table)).toEqual({ id: 128, how: [], next: [] }); // Tauros
  });
});
