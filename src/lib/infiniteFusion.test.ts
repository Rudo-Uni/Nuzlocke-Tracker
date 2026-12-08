import { describe, expect, it } from 'vitest';
import { POKEDEX, findPokemon } from './data';
import { IF_DEX, baseName, findIF, fusionName, fusionStats, ifNextEvolutions, ifStats, plainSpriteName } from './infiniteFusion';
import { cellFits, cellPosition, onlineUrl, parseCustomList, sheetSources, sourcesForNames } from './fusionSprites';
import { findGameRoot, readFile, type Folder } from './gameFolder';
import { fusionTyping } from './battle';

describe("Infinite Fusion's dex numbers", () => {
  it('runs 1..N with no gaps', () => {
    expect(IF_DEX.map((e) => e.id)).toEqual(IF_DEX.map((_, i) => i + 1));
  });

  it('Gen 1-2 match the national dex', () => {
    for (const e of IF_DEX.filter((e) => e.id <= 251)) {
      expect(findPokemon(e.name)?.id, e.name).toBe(e.id);
    }
  });

  it('later Pokémon have their own numbers (checked against the game folder)', () => {
    expect(findIF('Treecko')?.id).toBe(276);
    expect(findIF('litwick ')?.id).toBe(365);
    expect(findIF('Necrozma')?.id).toBe(450);
    expect(findIF('Luvdisc')?.id).toBe(501);
    expect(findIF('Whismur')?.id).toBe(520);
    expect(findIF('Sealeo')?.id).toBe(560);
  });

  it('a bare name means the first form; full form names work too', () => {
    expect(findIF('Oricorio')?.id).toBe(430);
    expect(findIF('Oricorio (Pom-Pom Style)')?.id).toBe(431);
    expect(findIF('Castform')?.id).toBe(552);
    expect(findIF('Castform (Sunny)')?.id).toBe(553);
  });

  it('every entry is a tracker Pokédex species, or a form of one', () => {
    for (const e of IF_DEX) expect(findPokemon(baseName(e.name)), e.name).toBeTruthy();
  });

  it('forms fall back to the base species for the standard sprite', () => {
    expect(plainSpriteName('Castform (Sunny)')).toBe('Castform');
    expect(plainSpriteName('Oricorio (Pau)')).toBe('Oricorio (Pau)'); // tracker Pokédex has this one
    expect(plainSpriteName('Pikachu')).toBe('Pikachu');
  });

  it('unknown names give nothing', () => {
    expect(findIF('Krillia')).toBeUndefined();
    expect(findIF('')).toBeUndefined();
    // A Pokémon that isn't in the game
    expect(findIF('Pikipek') ?? null).toBeNull();
    expect(POKEDEX.length).toBeGreaterThan(IF_DEX.length);
  });
});

describe('fusion typing uses the game types', () => {
  const types = (h: string, b: string) => {
    const t = fusionTyping(h, b);
    return t && [t.type1, t.type2];
  };
  it('Magnemite is Steel/Electric in Infinite Fusion', () => {
    expect(types('Magnemite', '')).toEqual(['Steel', 'Electric']);
    expect(types('Magnemite', 'Pikachu')).toEqual(['Steel', 'Electric']);
    // Pikachu head: body's second type would be Electric again, so its first type (Steel)
    expect(types('Pikachu', 'Magnemite')).toEqual(['Electric', 'Steel']);
  });
  it('forms have their own types', () => {
    expect(types('Castform (Sunny)', 'Pidgey')).toEqual(['Fire', 'Flying']);
    expect(types('Oricorio (Sensu Style)', '')).toEqual(['Ghost', 'Flying']);
  });
});

describe('sprite sheets', () => {
  it('square position: row = body / columns, column = body % columns', () => {
    expect(cellPosition(0, 10)).toEqual({ x: 0, y: 0 });
    expect(cellPosition(238, 20)).toEqual({ x: 18 * 96, y: 11 * 96 });
    expect(cellPosition(238, 10)).toEqual({ x: 8 * 96, y: 23 * 96 });
  });

  it('custom sheet first, then the auto-generated one; head picks the sheet', () => {
    const [custom, autogen] = sheetSources(365, 238);
    expect(custom.path.join('/')).toBe('Graphics/CustomBattlers/spritesheets/spritesheets_custom/365/365.png');
    expect([custom.columns, custom.index]).toEqual([20, 238]);
    expect(autogen.path.join('/')).toBe('Graphics/Battlers/spritesheets_autogen/365.png');
    expect([autogen.columns, autogen.index]).toEqual([10, 238]);
  });

  it('by name: Litwick head + Smoochum body', () => {
    expect(sourcesForNames('Litwick', 'Smoochum')?.[0].path.at(-1)).toBe('365.png');
    expect(sourcesForNames('Litwick', 'Smoochum')?.[0].index).toBe(238);
    expect(sourcesForNames('Treecko', '  ')?.[0].kind).toBe('base');
    expect(sourcesForNames('Krillia', 'Pikachu')).toBeNull();
  });
});

describe('fusion names', () => {
  it("head's start + body's end, like the game", () => {
    expect(fusionName('Litwick', 'Smoochum')).toBe('Litchum');
    expect(fusionName('Gengar', 'Pikachu')).toBe('Genchu');
    expect(fusionName('Pikachu', 'Gengar')).toBe('Pikagar');
    expect(fusionName('Pidgey', 'Charmander')).toBe('Pidmander');
  });

  it('a space before the end capitalises it', () => {
    expect(fusionName('Mr. Mime', 'Pikachu')).toBe('Mr. Chu');
  });

  it("Pokémon missing from the game's own table use their species", () => {
    expect(fusionName('Pikachu', 'Gastrodon (West)')).toBe('Pikatrodon');
    expect(fusionName('Inkay', 'Pikachu')).toBe('Inkchu');
  });

  it('unfused, unknown and empty names', () => {
    expect(fusionName('Litwick', '')).toBe('Litwick');
    expect(fusionName('Krillia', 'Pikachu')).toBe('');
    expect(fusionName('', '')).toBe('');
  });
});

describe('online sprites', () => {
  it("sheet addresses on the game's sprite server", () => {
    const [custom, autogen] = sheetSources(365, 238);
    expect(onlineUrl(custom)).toBe('https://infinitefusion.net/customsprites/spritesheets/spritesheets_custom/365/365.png');
    expect(onlineUrl(autogen)).toBe('https://infinitefusion.net/customsprites/spritesheets/spritesheets_autogen/365.png');
    expect(onlineUrl(sheetSources(25, null)[0])).toBe(
      'https://infinitefusion.net/customsprites/spritesheets/spritesheets_base/25.png',
    );
  });

  it('custom sprite list: alternates count as the same fusion', () => {
    const list = parseCustomList('1.1.png\n1.100a.png\r\n365.238.png\nnotes.txt\n');
    expect([...list].sort()).toEqual(['1.1', '1.100', '365.238']);
  });

  it('squares past the end of a shorter sheet are not used', () => {
    // Online auto-generated sheets are 960x4896: 510 squares.
    expect(cellFits(509, 10, 960, 4896)).toBe(true);
    expect(cellFits(510, 10, 960, 4896)).toBe(false);
  });
});

// A pretend folder tree for testing folder detection.
function fakeFolder(name: string, tree: Record<string, unknown>): Folder {
  return {
    name,
    async getDirectoryHandle(n) {
      const sub = tree[n];
      if (!sub || typeof sub !== 'object' || sub instanceof Blob) throw new Error('NotFound');
      return fakeFolder(n, sub as Record<string, unknown>);
    },
    async getFileHandle(n) {
      if (typeof tree[n] !== 'string') throw new Error('NotFound');
      return { getFile: async () => ({ name: n, text: tree[n] }) as unknown as File };
    },
  };
}

describe('finding the game folder', () => {
  const game = { 'Game.exe': 'x', Graphics: { Battlers: { spritesheets_autogen: { '1.png': 'png' } } } };

  it('accepts the InfiniteFusion folder itself', async () => {
    expect((await findGameRoot(fakeFolder('InfiniteFusion', game)))?.name).toBe('InfiniteFusion');
  });
  it('accepts the folder above it', async () => {
    expect((await findGameRoot(fakeFolder('Pokemon Infinite Fusion', { InfiniteFusion: game })))?.name).toBe('InfiniteFusion');
  });
  it('rejects anything else', async () => {
    expect(await findGameRoot(fakeFolder('Downloads', { Graphics: {} }))).toBeNull();
  });
  it('reads files by path, null when missing', async () => {
    const root = fakeFolder('InfiniteFusion', game);
    expect((await readFile(root, ['Graphics', 'Battlers', 'spritesheets_autogen', '1.png']))?.name).toBe('1.png');
    expect(await readFile(root, ['Graphics', 'Battlers', 'spritesheets_autogen', '2.png'])).toBeNull();
  });
});

describe('fusion base stats', () => {
  it("uses the game's own stats, which sometimes differ from the main series", () => {
    // Pikachu's Sp. Def is still 40 in Infinite Fusion (50 in the main series since Gen 6).
    expect(ifStats('Pikachu')).toEqual([35, 55, 40, 50, 40, 90]);
  });

  it('works fusion stats out like the game: head leads HP/Sp. Atk/Sp. Def, body leads Atk/Def/Speed', () => {
    // Litwick [50, 30, 55, 65, 55, 20] + Smoochum [45, 30, 15, 85, 65, 65], by hand:
    // HP 33+15, Atk 20+10, Def 10+18, SpA 43+28, SpD 36+21, Spe 43+6.
    expect(fusionStats('Litwick', 'Smoochum')).toEqual([48, 30, 28, 71, 57, 49]);
    // Swapped, the other part leads: HP 30+16, Atk 20+10, Def 36+5, SpA 56+21, SpD 43+18, Spe 13+21.
    expect(fusionStats('Smoochum', 'Litwick')).toEqual([46, 30, 41, 77, 61, 34]);
  });

  it('gives an unfused Pokémon its own stats', () => {
    expect(fusionStats('Litwick', '')).toEqual(ifStats('Litwick'));
  });

  it("gives no stats when a part isn't in the installed game", () => {
    expect(fusionStats('Tornadus', 'Litwick')).toBeNull();
    expect(fusionStats('Litwick', 'Nope')).toBeNull();
  });

  it('has stats for every entry except the few the installed game lacks', () => {
    expect(IF_DEX.filter((e) => !e.stats).length).toBeLessThanOrEqual(18);
    for (const e of IF_DEX) if (e.stats) expect(e.stats).toHaveLength(6);
  });
});

describe("Infinite Fusion's own evolutions", () => {
  it('uses the game methods, not the main series', () => {
    expect(ifNextEvolutions('Haunter')).toEqual([{ to: 'Gengar', how: ['Level 40', 'Use Linking Cord'] }]);
    expect(ifNextEvolutions('Eevee').find((e) => e.to === 'Espeon')?.how).toEqual(['Use Sun Stone']);
  });

  it('lists only the next stage, with branches', () => {
    expect(ifNextEvolutions('Kirlia').map((e) => e.to)).toEqual(['Gardevoir', 'Gallade']);
    expect(ifNextEvolutions('Ralts').map((e) => e.to)).toEqual(['Kirlia']);
  });

  it("is empty for final stages and Pokémon the game doesn't have", () => {
    expect(ifNextEvolutions('Gengar')).toEqual([]);
    expect(ifNextEvolutions('Tornadus')).toEqual([]);
  });

  it('only evolves into Pokémon that are in the game dex', () => {
    for (const e of IF_DEX) for (const evo of e.evolutions ?? []) expect(findIF(evo.to)).toBeTruthy();
  });
});
