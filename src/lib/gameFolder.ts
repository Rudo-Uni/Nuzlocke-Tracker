// Reading sprites from the player's own Infinite Fusion folder, using the
// browser's File System Access API (Chrome and Edge). Nothing is uploaded:
// the tracker only reads image files from the folder the player picks.

// Parts of the API that TypeScript's DOM types don't include yet.
type PermissionState = 'granted' | 'denied' | 'prompt';
interface PermissionHandle {
  queryPermission?(options: { mode: 'read' }): Promise<PermissionState>;
  requestPermission?(options: { mode: 'read' }): Promise<PermissionState>;
}
declare global {
  interface Window {
    showDirectoryPicker?(options?: { id?: string; mode?: 'read' }): Promise<FileSystemDirectoryHandle>;
  }
}

/** Minimal folder interface: real directory handles fit it, and tests can fake it. */
export interface Folder {
  name: string;
  getDirectoryHandle(name: string): Promise<Folder>;
  getFileHandle(name: string): Promise<{ getFile(): Promise<File> }>;
}

export const canPickFolders = (): boolean => typeof window !== 'undefined' && !!window.showDirectoryPicker;

/** Folder that proves we're in the game: the auto-generated fusion sprite sheets. */
const MARKER = ['Graphics', 'Battlers', 'spritesheets_autogen'];

async function hasPath(folder: Folder, parts: string[]): Promise<boolean> {
  try {
    let dir = folder;
    for (const p of parts) dir = await dir.getDirectoryHandle(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * The game's main folder (the one with Graphics in it), starting from what the
 * player picked: that folder itself, or the InfiniteFusion folder inside it.
 * Null if neither looks like the game.
 */
export async function findGameRoot(picked: Folder): Promise<Folder | null> {
  if (await hasPath(picked, MARKER)) return picked;
  try {
    const inner = await picked.getDirectoryHandle('InfiniteFusion');
    if (await hasPath(inner, MARKER)) return inner;
  } catch {
    // not there
  }
  return null;
}

/** A file inside the folder by path parts, or null if it doesn't exist. */
export async function readFile(root: Folder, parts: string[]): Promise<File | null> {
  try {
    let dir = root;
    for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p);
    return await (await dir.getFileHandle(parts[parts.length - 1])).getFile();
  } catch {
    return null;
  }
}

/** Ask the player to pick the game folder. Null if they cancel. */
export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return (await window.showDirectoryPicker?.({ id: 'infinite-fusion', mode: 'read' })) ?? null;
  } catch {
    return null; // cancelled
  }
}

/** Current read permission for a saved folder ('granted' if the browser doesn't ask). */
export async function permission(handle: FileSystemDirectoryHandle, request = false): Promise<PermissionState> {
  const h = handle as unknown as PermissionHandle;
  const fn = request ? h.requestPermission : h.queryPermission;
  if (!fn) return 'granted';
  try {
    return await fn.call(handle, { mode: 'read' });
  } catch {
    return 'denied';
  }
}

// ---- Remembering the folder between visits (folder handles can be kept in IndexedDB) ----

const DB = 'nuzlocke-tracker';
const STORE = 'handles';
const KEY = 'infinite-fusion-folder';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<unknown> {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function loadSavedFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return ((await withStore('readonly', (s) => s.get(KEY))) as FileSystemDirectoryHandle | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function saveFolder(handle: FileSystemDirectoryHandle | null): Promise<void> {
  try {
    await withStore('readwrite', (s) => (handle ? s.put(handle, KEY) : s.delete(KEY)));
  } catch {
    // Not fatal: the player just has to pick the folder again next time.
  }
}
