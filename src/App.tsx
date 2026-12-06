import { useEffect, useRef, useState } from 'react';
import { ALL_NAMES, getGame } from './lib/data';
import { IF_NAMES } from './lib/infiniteFusion';
import { createRun, exportRun, importRunFile, loadStore, saveStore, type Store } from './lib/runs';
import type { GameId, Run } from './lib/types';
import { BattleHelper } from './components/BattleHelper';
import { LookupPanel } from './components/LookupPanel';
import { EncounterTable } from './components/EncounterTable';
import { GameFolderBar } from './components/FusionSprites';
import { NewRunForm } from './components/NewRunForm';
import { PartyPanel } from './components/PartyPanel';
import { PokedexPage } from './components/PokedexPage';
import { UpdateBanner } from './components/UpdateBanner';

// Which page is open, from the address: "#pokedex/Ralts" is the Pokédex page; anything else is the tracker.
type Page = { page: 'tracker' } | { page: 'pokedex'; name: string };

function readPage(): Page {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (hash === 'pokedex' || hash.startsWith('pokedex/')) return { page: 'pokedex', name: hash.slice('pokedex/'.length) };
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
  const openPokedex = (name = lastDexName) => {
    window.location.hash = name ? `pokedex/${encodeURIComponent(name)}` : 'pokedex';
  };
  // Typing a name updates the address without adding a back-button step for every letter.
  const selectDex = (name: string, push: boolean) => {
    if (push) return openPokedex(name);
    history.replaceState(null, '', `#pokedex/${encodeURIComponent(name)}`);
    setLastDexName(name);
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

  return (
    <>
      <UpdateBanner />
      <header className="app-header">
        <h1>Nuzlocke Tracker</h1>
        <nav className="page-nav" aria-label="Pages">
          <button aria-current={page.page === 'tracker' ? 'page' : undefined} onClick={openTracker}>
            Tracker
          </button>
          <button aria-current={page.page === 'pokedex' ? 'page' : undefined} onClick={() => openPokedex()}>
            Pokédex
          </button>
        </nav>
        {page.page === 'tracker' && store.runs.length > 0 && (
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
        <div className="header-actions" hidden={page.page !== 'tracker'}>
          <button onClick={() => setShowNewRun(true)}>New run</button>
          {run && <button onClick={renameRun}>Rename</button>}
          {run && <button onClick={downloadRun}>Export</button>}
          <button onClick={() => fileInput.current?.click()}>Import</button>
          {run && (
            <button className="danger" onClick={deleteRun}>
              Delete
            </button>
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

      <main className={trackerLayout ? 'tracker-main' : undefined}>
        {page.page === 'pokedex' ? (
          <PokedexPage name={page.name} onSelect={selectDex} />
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
              <div className="run-title">
                <h2>{run.name}</h2>
                <span className="muted">{game.name}</span>
              </div>
              <div className="tracker-left">
                {run.gameId === 'infinite-fusion' && <GameFolderBar />}
                <PartyPanel run={run} onChange={updateRun} />
                <EncounterTable run={run} onChange={updateRun} />
              </div>
              {game.trackTypes && (
                <aside className="side">
                  <BattleHelper run={run}>
                    <LookupPanel />
                  </BattleHelper>
                </aside>
              )}
            </>
          )
        )}
      </main>

      {/* One shared suggestion list: full Pokédex for Emerald, the game's own roster for Infinite Fusion. */}
      <datalist id="dex-names">
        {(run?.gameId === 'infinite-fusion' ? IF_NAMES : ALL_NAMES).map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      <footer className="app-footer muted">
        Version {__APP_VERSION__} · built {__BUILD_DATE__} · Runs are saved in this browser only. Use Export to back them
        up or move them to another computer.
      </footer>
    </>
  );
}
