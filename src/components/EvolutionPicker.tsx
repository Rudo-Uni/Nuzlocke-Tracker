import { useEffect } from 'react';
import { Sprite } from './Sprite';
import { PokemonTypes } from './TypeBadge';

interface Props {
  from: string;
  options: string[];
  onPick: (name: string) => void;
  onClose: () => void;
}

/** Popup for Pokémon with more than one possible evolution (Eevee, Wurmple, Pikachu...). */
export function EvolutionPicker({ from, options, onPick, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evolve-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="evolve-title">What did {from} evolve into?</h2>
        <div className="evolve-options">
          {options.map((name) => (
            <button key={name} className="evolve-option" onClick={() => onPick(name)}>
              <Sprite name={name} size={80} />
              <span className="evolve-name">{name}</span>
              <PokemonTypes name={name} />
            </button>
          ))}
        </div>
        <div className="actions">
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
