// Fusion sprites from the game's own sprite sheets, the same way the game
// finds them (AutogenExtracter.rb / CustomSpriteExtracter.rb):
// - one sheet per HEAD (by Infinite Fusion dex number), sprites in 96px squares;
// - the BODY's number is the square: row = body / columns, column = body % columns;
// - custom (hand-drawn) sheets are 20 squares wide, auto-generated ones 10 wide;
// - a custom sprite is used when one exists, otherwise the auto-generated one.
// Unfused Pokémon use the first square of their base sheet.
import { readFile, type Folder } from './gameFolder';
import { findIF } from './infiniteFusion';

export const CELL = 96;

export interface SheetSource {
  /** Path inside the game folder. */
  path: string[];
  columns: number;
  /** Which square on the sheet. */
  index: number;
  kind: 'custom' | 'autogen' | 'base';
}

/** Top-left corner of square `index` on a sheet `columns` squares wide. */
export function cellPosition(index: number, columns: number): { x: number; y: number } {
  return { x: (index % columns) * CELL, y: Math.floor(index / columns) * CELL };
}

/** Sheets to try, in order, for head + body numbers (body null = unfused). */
export function sheetSources(headId: number, bodyId: number | null): SheetSource[] {
  if (bodyId === null) {
    return [{ path: ['Graphics', 'CustomBattlers', 'spritesheets', 'spritesheets_base', `${headId}.png`], columns: 10, index: 0, kind: 'base' }];
  }
  return [
    {
      path: ['Graphics', 'CustomBattlers', 'spritesheets', 'spritesheets_custom', `${headId}`, `${headId}.png`],
      columns: 20,
      index: bodyId,
      kind: 'custom',
    },
    { path: ['Graphics', 'Battlers', 'spritesheets_autogen', `${headId}.png`], columns: 10, index: bodyId, kind: 'autogen' },
  ];
}

/** Sheets for head + body names, or null if a name isn't in Infinite Fusion's dex. */
export function sourcesForNames(head: string, body: string): SheetSource[] | null {
  const h = findIF(head);
  if (!h) return null;
  if (!body.trim()) return sheetSources(h.id, null);
  const b = findIF(body);
  return b ? sheetSources(h.id, b.id) : null;
}

/** Cut one square out of a sheet. Null if the file is missing or the square is empty. */
async function cutSprite(root: Folder, src: SheetSource): Promise<string | null> {
  const file = await readFile(root, src.path);
  if (!file) return null;
  const { x, y } = cellPosition(src.index, src.columns);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, x, y, CELL, CELL);
  } catch {
    return null; // not an image, or the square is off the sheet
  }
  const canvas = document.createElement('canvas');
  canvas.width = CELL;
  canvas.height = CELL;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  // An empty square means there's no sprite here (e.g. no custom sprite drawn yet).
  const pixels = ctx.getImageData(0, 0, CELL, CELL).data;
  let empty = true;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] !== 0) {
      empty = false;
      break;
    }
  }
  if (empty) return null;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  return blob ? URL.createObjectURL(blob) : null;
}

/** Loads sprites from one game folder, remembering each one it has found. */
export class FusionSpriteLoader {
  private cache = new Map<string, Promise<string | null>>();

  constructor(private root: Folder) {}

  /** Image address for head + body (body '' = unfused), or null if there's no sprite. */
  sprite(head: string, body: string): Promise<string | null> {
    const sources = sourcesForNames(head, body);
    if (!sources) return Promise.resolve(null);
    const key = sources.map((s) => s.path.join('/') + '#' + s.index).join('|');
    let found = this.cache.get(key);
    if (!found) {
      found = (async () => {
        for (const src of sources) {
          const url = await cutSprite(this.root, src);
          if (url) return url;
        }
        return null;
      })();
      this.cache.set(key, found);
    }
    return found;
  }

  /** Free the cut-out images (when switching folders). */
  dispose() {
    for (const p of this.cache.values()) p.then((url) => url && URL.revokeObjectURL(url));
    this.cache.clear();
  }
}
