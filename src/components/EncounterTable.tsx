import { useMemo, useState } from 'react';
import { REGIONS, findPokemon } from '../lib/data';
import { evolutionOptions, findDuplicates, isUnexpectedForm } from '../lib/evolution';
import {
  MAX_PARTY,
  addCustomLocation,
  canJoinParty,
  getEncounter,
  removeCustomLocation,
  runLocations,
  toggleParty,
  updateEncounter,
} from '../lib/runs';
import { STATUSES, type Encounter, type Location, type Run } from '../lib/types';
import { PokemonTypes } from './TypeBadge';

type StatusFilter = 'all' | 'not-caught' | (typeof STATUSES)[number];

interface Props {
  run: Run;
  onChange: (run: Run) => void;
}

export function EncounterTable({ run, onChange }: Props) {
  const fusions = run.gameId === 'infinite-fusion';
  const regions = REGIONS[run.gameId];
  const [region, setRegion] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');

  const locations = useMemo(() => runLocations(run), [run]);
  const duplicates = useMemo(
    () => (fusions ? {} : findDuplicates(run.encounters, locations)),
    [fusions, run.encounters, locations],
  );
  const nameOf = (id: string) => locations.find((l) => l.id === id)?.name ?? id;

  const visible = locations.filter((loc) => {
    const enc = getEncounter(run, loc.id);
    if (region !== 'all' && loc.region !== region) return false;
    if (statusFilter === 'not-caught' && enc.status) return false;
    if (statusFilter !== 'all' && statusFilter !== 'not-caught' && enc.status !== statusFilter) return false;
    if (search.trim()) {
      const haystack = [loc.name, loc.region, loc.note ?? '', ...Object.values(enc)].join(' ').toLowerCase();
      if (!haystack.includes(search.trim().toLowerCase())) return false;
    }
    return true;
  });

  const update = (id: string, changes: Partial<Encounter>) => onChange(updateEncounter(run, id, changes));

  return (
    <section className="card">
      <div className="filters">
        {regions.length > 1 && (
          <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
            <option value="all">All regions</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        )}
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)} aria-label="Status">
          <option value="all">All statuses</option>
          <option value="not-caught">Not caught yet</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input
          type="search"
          placeholder="Search locations, Pokémon, nicknames, notes…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className="encounters">
          <thead>
            <tr>
              <th>Location</th>
              <th>{fusions ? 'Head' : 'Pokémon'}</th>
              <th>{fusions ? 'Body' : 'Current form'}</th>
              {!fusions && <th>Types</th>}
              <th>Nickname</th>
              <th>Status</th>
              {!fusions && <th>Ability</th>}
              <th>Notes</th>
              <th title={`Up to ${MAX_PARTY}, Alive only`}>Party</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((loc) => (
              <EncounterRow
                key={loc.id}
                loc={loc}
                run={run}
                fusions={fusions}
                duplicateOf={(duplicates[loc.id] ?? []).map(nameOf)}
                onUpdate={(changes) => update(loc.id, changes)}
                onToggleParty={() => onChange(toggleParty(run, loc.id))}
                onRemove={() => {
                  if (confirm(`Remove "${loc.name}" and anything recorded there?`)) onChange(removeCustomLocation(run, loc.id));
                }}
              />
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={9} className="muted center">
                  Nothing matches these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AddLocationForm regions={regions} onAdd={(r, n, note) => onChange(addCustomLocation(run, r, n, note))} />
    </section>
  );
}

interface RowProps {
  loc: Location;
  run: Run;
  fusions: boolean;
  duplicateOf: string[];
  onUpdate: (changes: Partial<Encounter>) => void;
  onToggleParty: () => void;
  onRemove: () => void;
}

function EncounterRow({ loc, run, fusions, duplicateOf, onUpdate, onToggleParty, onRemove }: RowProps) {
  const enc = getEncounter(run, loc.id);
  const inParty = run.party.includes(loc.id);
  const gone = enc.status === 'Dead' || enc.status === 'Failed';
  const unknown = !fusions && !!enc.pokemon.trim() && !findPokemon(enc.pokemon);
  const options = fusions ? [] : evolutionOptions(enc.pokemon);
  const badForm = !fusions && isUnexpectedForm(enc.pokemon, enc.currentForm);
  const formListId = `forms-${loc.id}`;

  return (
    <tr className={gone ? 'gone' : undefined}>
      <td className="location">
        <div className="loc-name">
          {loc.name}
          {loc.custom && (
            <button className="link danger" title="Remove this location" onClick={onRemove}>
              ✕
            </button>
          )}
        </div>
        <div className="loc-meta">
          {loc.kind !== 'wild' && <span className={`kind kind-${loc.kind}`}>{loc.kind}</span>}
          {loc.note && <span className="muted">{loc.note}</span>}
        </div>
      </td>
      <td>
        <input
          list="dex-names"
          value={enc.pokemon}
          className={unknown ? 'warn' : undefined}
          title={unknown ? "Not in the Pokédex. That's allowed, but typing and evolutions won't work." : undefined}
          onChange={(e) => onUpdate({ pokemon: e.target.value })}
        />
        {duplicateOf.length > 0 && (
          <div className="dupe" title="Same evolution line as another catch">
            Dupe of {duplicateOf.join(', ')}
          </div>
        )}
      </td>
      <td>
        {fusions ? (
          <input list="dex-names" value={enc.body} placeholder="Unfused" onChange={(e) => onUpdate({ body: e.target.value })} />
        ) : (
          <>
            <input
              list={formListId}
              value={enc.currentForm}
              placeholder={options.length ? 'Not evolved' : '—'}
              disabled={!enc.pokemon.trim()}
              className={badForm ? 'warn' : undefined}
              title={badForm ? `Not an evolution of ${enc.pokemon}` : undefined}
              onChange={(e) => onUpdate({ currentForm: e.target.value })}
            />
            <datalist id={formListId}>
              {options.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </>
        )}
      </td>
      {!fusions && (
        <td>
          <PokemonTypes name={enc.currentForm.trim() || enc.pokemon} />
        </td>
      )}
      <td>
        <input value={enc.nickname} onChange={(e) => onUpdate({ nickname: e.target.value })} />
      </td>
      <td>
        <select
          value={enc.status}
          className={enc.status ? `status status-${enc.status.toLowerCase()}` : 'status'}
          onChange={(e) => onUpdate({ status: e.target.value as Encounter['status'] })}
        >
          <option value="">—</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </td>
      {!fusions && (
        <td>
          <input value={enc.ability} onChange={(e) => onUpdate({ ability: e.target.value })} />
        </td>
      )}
      <td>
        <input value={enc.notes} onChange={(e) => onUpdate({ notes: e.target.value })} />
      </td>
      <td className="center">
        <input
          type="checkbox"
          checked={inParty}
          disabled={!inParty && !canJoinParty(run, loc.id)}
          title={enc.status !== 'Alive' ? 'Only Alive Pokémon can be in the party' : undefined}
          onChange={onToggleParty}
          aria-label={`${loc.name} in party`}
        />
      </td>
    </tr>
  );
}

function AddLocationForm({ regions, onAdd }: { regions: string[]; onAdd: (region: string, name: string, note: string) => void }) {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [region, setRegion] = useState(regions[0]);
  return (
    <form
      className="add-location"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd(region, name.trim(), note.trim());
        setName('');
        setNote('');
      }}
    >
      <strong>Add a location</strong>
      {regions.length > 1 && (
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region for new location">
          {regions.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      )}
      <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <button type="submit" disabled={!name.trim()}>
        Add
      </button>
    </form>
  );
}
