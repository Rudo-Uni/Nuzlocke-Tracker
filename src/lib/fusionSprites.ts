// Fusion sprites from the game's own sprite sheets, the same way the game
// finds them (AutogenExtracter.rb / CustomSpriteExtracter.rb):
// - one sheet per HEAD (by Infinite Fusion dex number), sprites in 96px squares;
// - the BODY's number is the square: row = body / columns, column = body % columns;
// - custom (hand-drawn) sheets are 20 squares wide, auto-generated ones 10 wide;
// - a custom sprite is used when one exists, otherwise the auto-generated one.
// Unfused Pokémon use the first square of their base sheet.
//
// The sheets come from one of two places:
// - online, from the game's own sprite server (the default; works anywhere);
// - the player's game folder, if they pick it (exact, up to date, offline).
import { readFile, type Folder } from './gameFolder';
import { findIF } from './infiniteFusion';

export const CELL = 96;

export interface SheetSource {
  /** Head number (the sheet). */
  head: number;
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
    return [
      {
        head: headId,
        path: ['Graphics', 'CustomBattlers', 'spritesheets', 'spritesheets_base', `${headId}.png`],
        columns: 10,
        index: 0,
        kind: 'base',
      },
    ];
  }
  return [
    {
      head: headId,
      path: ['Graphics', 'CustomBattlers', 'spritesheets', 'spritesheets_custom', `${headId}`, `${headId}.png`],
      columns: 20,
      index: bodyId,
      kind: 'custom',
    },
    {
      head: headId,
      path: ['Graphics', 'Battlers', 'spritesheets_autogen', `${headId}.png`],
      columns: 10,
      index: bodyId,
      kind: 'autogen',
    },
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

/**
 * A sprite to show: one 96px square of an image. For a sprite cut out of a
 * folder sheet the image is just that square; for an online sheet it's the
 * whole sheet, and the square is shown by positioning it.
 */
export interface SpriteImage {
  src: string;
  x: number;
  y: number;
  sheetWidth: number;
  sheetHeight: number;
}

export interface SpriteLoader {
  /** The sprite for head + body (body '' = unfused), or null if there isn't one. */
  sprite(head: string, body: string): Promise<SpriteImage | null>;
  dispose(): void;
}

/** Loads sprites from one game folder, remembering each one it has found. */
export class FusionSpriteLoader implements SpriteLoader {
  private cache = new Map<string, Promise<SpriteImage | null>>();

  constructor(private root: Folder) {}

  sprite(head: string, body: string): Promise<SpriteImage | null> {
    const sources = sourcesForNames(head, body);
    if (!sources) return Promise.resolve(null);
    const key = sources.map((s) => s.path.join('/') + '#' + s.index).join('|');
    let found = this.cache.get(key);
    if (!found) {
      found = (async () => {
        for (const src of sources) {
          const url = await cutSprite(this.root, src);
          if (url) return { src: url, x: 0, y: 0, sheetWidth: CELL, sheetHeight: CELL };
        }
        return null;
      })();
      this.cache.set(key, found);
    }
    return found;
  }

  /** Free the cut-out images (when switching folders). */
  dispose() {
    for (const p of this.cache.values()) p.then((img) => img && URL.revokeObjectURL(img.src));
    this.cache.clear();
  }
}

// ---- Online: the game's own sprite server ----
// The game downloads its sheets from here (Data/Scripts/DownloadedSettings.rb).
// The server doesn't let other websites read the pixels, so sheets are shown
// as-is with the right square in view, and the game's list of drawn custom
// sprites says whether a custom square exists.

export const ONLINE_SHEETS = 'https://infinitefusion.net/customsprites/spritesheets';
export const ONLINE_CUSTOM_LIST =
  'https://raw.githubusercontent.com/infinitefusion/pif-downloadables/refs/heads/master/CUSTOM_SPRITES';

/** Address of a sheet on the sprite server (same layout as the game folder from "spritesheets_*" on). */
export function onlineUrl(src: SheetSource): string {
  const from = src.path.findIndex((p) => p.startsWith('spritesheets_'));
  return `${ONLINE_SHEETS}/${src.path.slice(from).join('/')}`;
}

/** "head.body" for every custom sprite in the list (alternate versions like 1.2a.png count as 1.2). */
export function parseCustomList(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/^(\d+)\.(\d+)[a-z]*\.png/gm)) out.add(`${m[1]}.${m[2]}`);
  return out;
}

/** Whether square `index` fits on a sheet of this size. */
export function cellFits(index: number, columns: number, width: number, height: number): boolean {
  const { x, y } = cellPosition(index, columns);
  return x + CELL <= width && y + CELL <= height;
}

/** Size of an image at an address (readable even when the pixels aren't), or null if it doesn't load. */
function imageSize(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export class OnlineSpriteLoader implements SpriteLoader {
  private sizes = new Map<string, Promise<{ width: number; height: number } | null>>();
  private customList: Promise<Set<string> | null> | null = null;
  private cache = new Map<string, Promise<SpriteImage | null>>();

  private custom(): Promise<Set<string> | null> {
    this.customList ??= fetch(ONLINE_CUSTOM_LIST)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then(parseCustomList)
      .catch(() => {
        this.customList = null; // try again next time (e.g. was offline)
        return null; // meanwhile: auto-generated sprites only
      });
    return this.customList;
  }

  private size(url: string) {
    let s = this.sizes.get(url);
    if (!s) {
      s = imageSize(url);
      this.sizes.set(url, s);
      s.then((size) => size || this.sizes.delete(url)); // retry failed loads later
    }
    return s;
  }

  sprite(head: string, body: string): Promise<SpriteImage | null> {
    const sources = sourcesForNames(head, body);
    if (!sources) return Promise.resolve(null);
    const key = sources.map((s) => onlineUrl(s) + '#' + s.index).join('|');
    let found = this.cache.get(key);
    if (!found) {
      found = (async () => {
        for (const src of sources) {
          if (src.kind === 'custom' && !(await this.custom())?.has(`${src.head}.${src.index}`)) continue;
          const url = onlineUrl(src);
          const size = await this.size(url);
          // Sheets on the server can be shorter than the dex (newest Pokémon missing).
          if (!size || !cellFits(src.index, src.columns, size.width, size.height)) continue;
          const { x, y } = cellPosition(src.index, src.columns);
          return { src: url, x, y, sheetWidth: size.width, sheetHeight: size.height };
        }
        return null;
      })();
      this.cache.set(key, found);
      found.then((img) => img || this.cache.delete(key)); // not found: may be offline, look again later
    }
    return found;
  }

  dispose() {
    this.cache.clear();
  }
}
