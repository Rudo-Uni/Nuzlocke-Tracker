import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  canPickFolders,
  findGameRoot,
  loadSavedFolder,
  permission,
  pickFolder,
  saveFolder,
} from '../lib/gameFolder';
import { FusionSpriteLoader } from '../lib/fusionSprites';

type Status =
  | { kind: 'unsupported' }
  | { kind: 'checking' }
  | { kind: 'none' }
  | { kind: 'needs-permission'; handle: FileSystemDirectoryHandle }
  | { kind: 'wrong-folder'; name: string }
  | { kind: 'ready'; name: string; loader: FusionSpriteLoader };

interface Ctx {
  status: Status;
  connect(): void;
  allow(): void;
  disconnect(): void;
}

const FusionSpritesContext = createContext<Ctx>({
  status: { kind: 'unsupported' },
  connect() {},
  allow() {},
  disconnect() {},
});

/** Keeps track of the player's Infinite Fusion folder for real fusion sprites. */
export function FusionSpritesProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(canPickFolders() ? { kind: 'checking' } : { kind: 'unsupported' });

  const use = useCallback(async (handle: FileSystemDirectoryHandle) => {
    const root = await findGameRoot(handle);
    if (!root) {
      setStatus({ kind: 'wrong-folder', name: handle.name });
      return;
    }
    await saveFolder(handle);
    setStatus((old) => {
      if (old.kind === 'ready') old.loader.dispose();
      return { kind: 'ready', name: handle.name, loader: new FusionSpriteLoader(root) };
    });
  }, []);

  // On start: reuse the folder picked last time if the browser still allows it.
  useEffect(() => {
    if (!canPickFolders()) return;
    (async () => {
      const handle = await loadSavedFolder();
      if (!handle) return setStatus({ kind: 'none' });
      if ((await permission(handle)) === 'granted') await use(handle);
      else setStatus({ kind: 'needs-permission', handle });
    })();
  }, [use]);

  const ctx: Ctx = {
    status,
    connect: async () => {
      const handle = await pickFolder();
      if (handle) await use(handle);
    },
    // Browsers ask again after a restart; this has to come from a click.
    allow: async () => {
      if (status.kind !== 'needs-permission') return;
      if ((await permission(status.handle, true)) === 'granted') await use(status.handle);
    },
    disconnect: async () => {
      await saveFolder(null);
      setStatus((old) => {
        if (old.kind === 'ready') old.loader.dispose();
        return { kind: 'none' };
      });
    },
  };
  return <FusionSpritesContext.Provider value={ctx}>{children}</FusionSpritesContext.Provider>;
}

/** Image address of the game's sprite for head + body, or null (no folder, unknown name, still loading). */
export function useFusionSprite(head: string, body: string): string | null {
  const { status } = useContext(FusionSpritesContext);
  const loader = status.kind === 'ready' ? status.loader : null;
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    if (!loader || !head.trim()) return;
    let live = true;
    loader.sprite(head, body).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [loader, head, body]);
  return url;
}

/** The game's own sprite for a fusion (or unfused Pokémon); shows `fallback` until one is found. */
export function FusionSprite({
  head,
  body,
  size,
  fallback = null,
}: {
  head: string;
  body: string;
  size: number;
  fallback?: ReactNode;
}) {
  const url = useFusionSprite(head, body);
  if (!url) return <>{fallback}</>;
  const label = body.trim() ? `${head.trim()}/${body.trim()}` : head.trim();
  return <img src={url} width={size} height={size} alt={label} title={label} className="sprite fusion-sprite" />;
}

/** One-line bar for connecting the game folder. */
export function GameFolderBar() {
  const { status, connect, allow, disconnect } = useContext(FusionSpritesContext);
  if (status.kind === 'checking') return null;
  return (
    <div className="game-folder-bar">
      {status.kind === 'unsupported' && (
        <span className="muted">Real fusion sprites need Chrome or Edge (they're read from your game folder).</span>
      )}
      {status.kind === 'none' && (
        <>
          <span>
            <strong>Fusion sprites:</strong> point the tracker at your Pokémon Infinite Fusion folder to show the game's
            own fusion sprites.
          </span>
          <button className="primary" onClick={connect}>
            Choose game folder
          </button>
          <span className="muted small">Nothing is uploaded; sprites are only read from the folder.</span>
        </>
      )}
      {status.kind === 'needs-permission' && (
        <>
          <span>
            <strong>Fusion sprites:</strong> your browser needs permission again to read "{status.handle.name}".
          </span>
          <button className="primary" onClick={allow}>
            Allow
          </button>
          <button className="link" onClick={disconnect}>
            Forget folder
          </button>
        </>
      )}
      {status.kind === 'wrong-folder' && (
        <>
          <span className="warn-text">
            "{status.name}" doesn't look like the Infinite Fusion folder. Pick the folder with Game.exe in it (or the
            one above it).
          </span>
          <button onClick={connect}>Choose again</button>
        </>
      )}
      {status.kind === 'ready' && (
        <>
          <span>
            <strong>Fusion sprites</strong> from "{status.name}" ✓
          </span>
          <button className="link" onClick={connect}>
            Change folder
          </button>
          <button className="link danger" onClick={disconnect}>
            Stop using
          </button>
        </>
      )}
    </div>
  );
}
