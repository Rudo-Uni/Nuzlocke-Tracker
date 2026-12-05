import { useState } from 'react';
import { GAMES } from '../lib/data';
import type { GameId } from '../lib/types';

interface Props {
  defaultGame?: GameId;
  onCreate: (gameId: GameId, name: string, keepCustomLocations: boolean) => void;
  onCancel?: () => void;
  /** Offer to carry over custom locations from the current run of the same game. */
  canKeepLocations?: (gameId: GameId) => boolean;
}

export function NewRunForm({ defaultGame = 'emerald-randolocke', onCreate, onCancel, canKeepLocations }: Props) {
  const [gameId, setGameId] = useState<GameId>(defaultGame);
  const [name, setName] = useState('');
  const [keep, setKeep] = useState(true);
  const game = GAMES.find((g) => g.id === gameId)!;
  const offerKeep = canKeepLocations?.(gameId) ?? false;

  return (
    <form
      className="card new-run"
      onSubmit={(e) => {
        e.preventDefault();
        onCreate(gameId, name.trim() || `${game.name} run`, offerKeep && keep);
      }}
    >
      <h2>New run</h2>
      <label>
        Game
        <select value={gameId} onChange={(e) => setGameId(e.target.value as GameId)}>
          {GAMES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Run name
        <input value={name} placeholder={`${game.name} run`} onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      {offerKeep && (
        <label className="inline">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          Keep the locations I added in the current run
        </label>
      )}
      <p className="muted">
        {game.fusions ? 'Tracks fusions (head + body). No type maths.' : 'Tracks types and evolutions, with a battle helper.'}
      </p>
      <div className="actions">
        <button type="submit" className="primary">
          Start run
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
