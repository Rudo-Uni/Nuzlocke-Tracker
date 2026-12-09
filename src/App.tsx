import { HeaderScene } from './components/HeaderScene';
import { ThemeToggle } from './components/ThemeToggle';
import { applyTheme, loadTheme, type Theme } from './lib/theme';
import { useEffect, useRef, useState } from 'react';
import { getGame } from './lib/data';
import { createRun, exportRun, importRunFile, loadStore, saveStore, type Store } from './lib/runs';
import type { GameId, Run } from './lib/types';
import { BattleHelper } from './components/BattleHelper';
import { EncounterTable } from './components/EncounterTable';
import { GameFolderBar } from './components/FusionSprites';
import { NewRunForm } from './components/NewRunForm';
import { PartyPanel } from './components/PartyPanel';
import { BoxPage } from './components/BoxPage';
import { PokedexPage } from './components/PokedexPage';
import { UpdateBanner } from './components/UpdateBanner';

// Which page is open, from the address: "#pokedex/Ralts" is the Pokédex page; anything else is the tracker.
type Page = { page: 'tracker' } | { page: 'box' } | { page: 'pokedex'; name: string };

function readPage(): Page {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (hash === 'pokedex' || hash.startsWith('pokedex/')) return { page: 'pokedex', name: hash.slice('pokedex/'.length) };
  if (hash === 'box') return { page: 'box' };
  return { page: 'tracker' };
}

export default function App() {
  const [page, setPage] = useState<Page>(readPage);
  const [lastDexName, setLastDexName] = useState('');
  useEffect(() => {
    const onHash = () => setPage(readPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (page.page === 'pokedex' && page.name) setLastDexName(page.name);
  }, [page]);

  const openTracker = () => {
    window.location.hash = '';
  };
  const openBox = () => {
    window.location.hash = 'box';
  };
  const openPokedex = (name = lastDexName) => {
    window.location.hash = name ? `pokedex/${encodeURIComponent(name)}` : 'pokedex';
  };
  // Typing a name updates the address without adding a back-button step for every letter.
  const selectDex = (name: string, push: boolean) => {
    if (push) return openPokedex(name);
    history.replaceState(null, '', `#pokedex/${encodeURIComponent(name)}`);
    setLastDexName(name);
  };

  const [theme, setThemeState] = useState<Theme>(loadTheme);
  const setTheme = (t: Theme) => {
    applyTheme(t);
    setThemeState(t);
  };
  const [store, setStore] = useState<Store>(loadStore);
  const [saveFailed, setSaveFailed] = useState(false);
  const [showNewRun, setShowNewRun] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSaveFailed(!saveStore(store));
  }, [store]);

  const run = store.runs.find((r) => r.id === store.activeRunId) ?? null;

  const updateRun = (next: Run) =>
    setStore((s) => ({ ...s, runs: s.runs.map((r) => (r.id === next.id ? next : r)) }));

  const addRun = (next: Run) => {
    setStore((s) => ({ ...s, runs: [...s.runs, next], activeRunId: next.id }));
    setShowNewRun(false);
  };

  const createNewRun = (gameId: GameId, name: string, keepCustomLocations: boolean) =>
    addRun(createRun(gameId, name, keepCustomLocations && run ? run.customLocations : []));

  const renameRun = () => {
    if (!run) return;
    const name = prompt('Rename this run:', run.name)?.trim();
    if (name) updateRun({ ...run, name });
  };

  const deleteRun = () => {
    if (!run || !confirm(`Delete "${run.name}"? This can't be undone. Export it first if you want a copy.`)) return;
    setStore((s) => {
      const runs = s.runs.filter((r) => r.id !== run.id);
      return { ...s, runs, activeRunId: runs[0]?.id ?? null };
    });
  };

  const downloadRun = () => {
    if (!run) return;
    const blob = new Blob([exportRun(run)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${run.name.replace(/[^\w\- ]+/g, '').trim() || 'run'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFile = async (file: File) => {
    try {
      addRun(importRunFile(await file.text()));
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const game = run ? getGame(run.gameId) : null;
  const showWelcome = !run || showNewRun;
  // Wide screens: encounters scroll on the left, battle helper fixed on the right.
  const trackerLayout = page.page === 'tracker' && !showWelcome && !!game?.trackTypes;
  // The box uses the same two-column, no-page-scroll layout: box on the left, team on the right.
  const boxLayout = page.page === 'box' && !!run;

  return (
    <>
      <UpdateBanner />
      <header className="app-header">
        <HeaderScene dark={theme === 'dark'} />
        <h1 title={`Version ${__APP_VERSION__} · built ${__BUILD_DATE__}`}>Nuzlocke Tracker</h1>
        <nav className="page-nav" aria-label="Pages">
          <button aria-current={page.page === 'tracker' ? 'page' : undefined} onClick={openTracker}>
            Tracker
          </button>
          <button aria-current={page.page === 'box' ? 'page' : undefined} onClick={openBox}>
            Box
          </button>
          <button aria-current={page.page === 'pokedex' ? 'page' : undefined} onClick={() => openPokedex()}>
            Pokédex
          </button>
        </nav>
        {(page.page === 'tracker' || page.page === 'box') && store.runs.length > 0 && (
          <select
            className="run-select"
            value={store.activeRunId ?? ''}
            onChange={(e) => {
              setStore((s) => ({ ...s, activeRunId: e.target.value }));
              setShowNewRun(false);
            }}
            aria-label="Current run"
          >
            {store.runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} · {getGame(r.gameId).name}
              </option>
            ))}
          </select>
        )}
        {/* Infinite Fusion: where fusion sprites come from (online or the game folder). */}
        {trackerLayout && run?.gameId === 'infinite-fusion' && <GameFolderBar />}
        <div className="header-actions">
          <ThemeToggle theme={theme} onChange={setTheme} />
          {page.page === 'tracker' && (
            <>
              <button onClick={() => setShowNewRun(true)}>New run</button>
              {run && <button onClick={renameRun}>Rename</button>}
              {run && (
                <button
                  onClick={downloadRun}
                  title="Runs are saved in this browser only. Export saves this run to a file, to back it up or move it to another computer."
                >
                  Export
                </button>
              )}
              <button onClick={() => fileInput.current?.click()}>Import</button>
              {run && (
                <button className="danger" onClick={deleteRun}>
                  Delete
                </button>
              )}
            </>
          )}
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      {saveFailed && (
        <div className="save-warning">
          Your browser isn't letting the tracker save (private window or storage turned off). Use Export to keep a copy.
        </div>
      )}

      <main className={trackerLayout || boxLayout ? 'tracker-main' : undefined}>
        {page.page === 'pokedex' ? (
          <PokedexPage name={page.name} onSelect={selectDex} />
        ) : page.page === 'box' ? (
          run ? (
            <BoxPage run={run} onChange={updateRun} />
          ) : (
            <div className="welcome">
              <p className="muted">Start a run on the Tracker tab: the Pokémon you catch will show up here.</p>
            </div>
          )
        ) : showWelcome ? (
          <div className="welcome">
            {!run && (
              <p className="muted">
                Start a run to begin tracking, or Import a run file (including saves from the old Infinite Fusion tracker
                page).
              </p>
            )}
            <NewRunForm
              defaultGame={run?.gameId}
              onCreate={createNewRun}
              onCancel={run ? () => setShowNewRun(false) : undefined}
              canKeepLocations={(gameId) => !!run && run.gameId === gameId && run.customLocations.length > 0}
            />
          </div>
        ) : (
          run &&
          game && (
            <>
              {/* Run name across the top; party and encounters on the left (only the locations
                  list scrolls on wide screens); the battle helper stays in view on the right. */}
              <div className="tracker-left">
                <PartyPanel run={run} onChange={updateRun} />
                <EncounterTable run={run} onChange={updateRun} />
              </div>
              {game.trackTypes && (
                <aside className="side">
                  <BattleHelper run={run} />
                </aside>
              )}
            </>
          )
        )}
      </main>

    </>
  );
}
