import { useEffect, useRef, useState } from 'react';
import { ALL_NAMES, SPECIES_NAMES, getGame } from './lib/data';
import { createRun, exportRun, importRunFile, loadStore, saveStore, type Store } from './lib/runs';
import type { GameId, Run } from './lib/types';
import { BattleHelper } from './components/BattleHelper';
import { EncounterTable } from './components/EncounterTable';
import { NewRunForm } from './components/NewRunForm';
import { PartyPanel } from './components/PartyPanel';
import { UpdateBanner } from './components/UpdateBanner';

type Tab = 'encounters' | 'battle';

export default function App() {
  const [store, setStore] = useState<Store>(loadStore);
  const [saveFailed, setSaveFailed] = useState(false);
  const [showNewRun, setShowNewRun] = useState(false);
  const [tab, setTab] = useState<Tab>('encounters');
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
    setTab('encounters');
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

  return (
    <>
      <UpdateBanner />
      <header className="app-header">
        <h1>Nuzlocke Tracker</h1>
        {store.runs.length > 0 && (
          <select
            className="run-select"
            value={store.activeRunId ?? ''}
            onChange={(e) => {
              setStore((s) => ({ ...s, activeRunId: e.target.value }));
              setShowNewRun(false);
              setTab('encounters');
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
        <div className="header-actions">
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

      <main>
        {showWelcome ? (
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
              <div className="run-title">
                <h2>{run.name}</h2>
                <span className="muted">{game.name}</span>
              </div>
              <PartyPanel run={run} onChange={updateRun} />
              {game.trackTypes && (
                <nav className="tabs">
                  <button className={tab === 'encounters' ? 'active' : ''} onClick={() => setTab('encounters')}>
                    Encounters
                  </button>
                  <button className={tab === 'battle' ? 'active' : ''} onClick={() => setTab('battle')}>
                    Battle helper
                  </button>
                </nav>
              )}
              {game.trackTypes && tab === 'battle' ? (
                <BattleHelper run={run} />
              ) : (
                <EncounterTable run={run} onChange={updateRun} />
              )}
            </>
          )
        )}
      </main>

      {/* One shared suggestion list: full Pokédex for Emerald, species names for Infinite Fusion. */}
      <datalist id="dex-names">
        {(run?.gameId === 'infinite-fusion' ? SPECIES_NAMES : ALL_NAMES).map((n) => (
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
