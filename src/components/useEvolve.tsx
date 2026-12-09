import { useState } from 'react';
import { nextEvolutions } from '../lib/evolution';
import { ifNextEvolutions } from '../lib/infiniteFusion';
import { displayName, getEncounter, updateEncounter } from '../lib/runs';
import type { Run } from '../lib/types';
import { EvolutionPicker } from './EvolutionPicker';

/** The two name boxes of an Infinite Fusion catch. */
export type FusionPart = 'pokemon' | 'body';

interface PickerState {
  locationId: string;
  from: string;
  options: string[];
  /** Infinite Fusion: which part evolves, and how each option evolves (the game's methods). */
  part?: FusionPart;
  how?: Record<string, string[]>;
}

/**
 * Evolving a catch, shared by the Tracker and the Box. One option evolves
 * straight away; several open the picker (render `picker` somewhere).
 * - evolve: Emerald, sets the current form (the original catch is kept).
 * - evolvePart: Infinite Fusion, the head or body evolves on its own, using the
 *   game's own evolutions; the name in that box is replaced.
 */
export function useEvolve(run: Run, onChange: (run: Run) => void) {
  const [state, setState] = useState<PickerState | null>(null);

  const evolve = (id: string) => {
    const from = displayName(getEncounter(run, id));
    const options = nextEvolutions(from);
    if (options.length === 1) onChange(updateEncounter(run, id, { currentForm: options[0] }));
    else if (options.length > 1) setState({ locationId: id, from, options });
  };

  const evolvePart = (id: string, part: FusionPart) => {
    const from = getEncounter(run, id)[part];
    const evolutions = ifNextEvolutions(from);
    if (evolutions.length === 1) onChange(updateEncounter(run, id, { [part]: evolutions[0].to }));
    else if (evolutions.length > 1)
      setState({
        locationId: id,
        from,
        part,
        options: evolutions.map((e) => e.to),
        how: Object.fromEntries(evolutions.map((e) => [e.to, e.how])),
      });
  };

  const picker = state && (
    <EvolutionPicker
      from={state.from}
      options={state.options}
      how={state.how}
      fusion={!!state.part}
      onClose={() => setState(null)}
      onPick={(name) => {
        onChange(updateEncounter(run, state.locationId, state.part ? { [state.part]: name } : { currentForm: name }));
        setState(null);
      }}
    />
  );

  return { evolve, evolvePart, picker };
}
