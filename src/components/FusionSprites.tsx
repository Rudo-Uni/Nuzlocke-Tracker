import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  canPickFolders,
  findGameRoot,
  loadSavedFolder,
  permission,
  pickFolder,
  saveFolder,
} from '../lib/gameFolder';
import { FusionSpriteLoader, OnlineSpriteLoader, type SpriteImage } from '../lib/fusionSprites';

// Online sprites are the default; one loader for the whole app.
const online = new OnlineSpriteLoader();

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

/**
 * The game's sprite for head + body: from the game folder if one is connected,
 * otherwise from the game's sprite server. Null while loading or if there's none.
 */
export function useFusionSprite(head: string, body: string): SpriteImage | null {
  const { status } = useContext(FusionSpritesContext);
  const folder = status.kind === 'ready' ? status.loader : null;
  const [img, setImg] = useState<SpriteImage | null>(null);
  useEffect(() => {
    setImg(null);
    if (!head.trim()) return;
    let live = true;
    (async () => {
      const found = (folder && (await folder.sprite(head, body))) || (await online.sprite(head, body));
      if (live) setImg(found);
    })();
    return () => {
      live = false;
    };
  }, [folder, head, body]);
  return img;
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
  const img = useFusionSprite(head, body);
  if (!img) return <>{fallback}</>;
  const label = body.trim() ? `${head.trim()}/${body.trim()}` : head.trim();
  const scale = size / 96;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="sprite fusion-sprite"
      style={{
        width: size,
        height: size,
        backgroundImage: `url("${img.src}")`,
        backgroundPosition: `${-img.x * scale}px ${-img.y * scale}px`,
        backgroundSize: `${img.sheetWidth * scale}px ${img.sheetHeight * scale}px`,
      }}
    />
  );
}

/** One-line bar: where fusion sprites come from, with the optional game folder. */
export function GameFolderBar() {
  const { status, connect, allow, disconnect } = useContext(FusionSpritesContext);
  if (status.kind === 'checking') return null;
  return (
    <div className="game-folder-bar">
      {status.kind === 'unsupported' && (
        <span className="small" title="Fusion sprites are loaded from the game's sprite server.">
          Sprites: online
        </span>
      )}
      {status.kind === 'none' && (
        <>
          <span
            className="small"
            title="Fusion sprites are loaded from the game's sprite server. For exact sprites that also work offline, use your game folder instead."
          >
            Sprites: online
          </span>
          <button
            onClick={connect}
            title="For exact sprites that also work offline, read them from your Infinite Fusion folder (never uploaded)."
          >
            Use game folder
          </button>
        </>
      )}
      {status.kind === 'needs-permission' && (
        <>
          <span className="small">
            Your browser needs permission again to read "{status.handle.name}" (using online sprites until then).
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
          <span className="warn-text small">
            "{status.name}" doesn't look like the Infinite Fusion folder. Pick the folder with Game.exe in it (or the
            one above it). Using online sprites for now.
          </span>
          <button onClick={connect}>Choose again</button>
          <button className="link" onClick={disconnect}>
            Cancel
          </button>
        </>
      )}
      {status.kind === 'ready' && (
        <>
          <span className="small" title="Fusion sprites are read from your game folder (never uploaded).">
            Sprites: game folder "{status.name}" ✓
          </span>
          <button className="link" onClick={connect}>
            Change folder
          </button>
          <button className="link danger" onClick={disconnect}>
            Use online sprites
          </button>
        </>
      )}
    </div>
  );
}
