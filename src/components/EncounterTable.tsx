import { useMemo, useState } from 'react';
import { ALL_NAMES, REGIONS, findPokemon } from '../lib/data';
import { findDuplicates, isUnexpectedForm, nextEvolutions, previousStage } from '../lib/evolution';
import {
  MAX_PARTY,
  addCustomLocation,
  canJoinParty,
  clearEncounter,
  displayName,
  getEncounter,
  hasEntry,
  removeCustomLocation,
  runLocations,
  toggleParty,
  updateEncounter,
} from '../lib/runs';
import { STATUSES, type Encounter, type Location, type Run } from '../lib/types';
import { IF_NAMES, fusionName, ifNextEvolutions, plainSpriteName } from '../lib/infiniteFusion';
import { fusionTyping, ifTypingOf, typingOf } from '../lib/battle';
import { MatchupHover, fusionHoverStats } from './MatchupHover';
import { EvolutionPicker } from './EvolutionPicker';
import { FusionSprite } from './FusionSprites';
import { NameInput } from './NameInput';
import { Sprite } from './Sprite';
import { PokemonTypes } from './TypeBadge';

type StatusFilter = 'all' | 'not-caught' | (typeof STATUSES)[number];

interface Props {
  run: Run;
  onChange: (run: Run) => void;
}

interface PickerState {
  locationId: string;
  from: string;
  options: string[];
  /** Infinite Fusion: which box evolves, and how each option evolves (the game's methods). */
  part?: FusionPart;
  how?: Record<string, string[]>;
}

/** The two name boxes of an Infinite Fusion row. */
type FusionPart = 'pokemon' | 'body';

export function EncounterTable({ run, onChange }: Props) {
  const fusions = run.gameId === 'infinite-fusion';
  const regions = REGIONS[run.gameId];
  const [region, setRegion] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [picker, setPicker] = useState<PickerState | null>(null);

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

  // One option evolves straight away; several open the picker.
  const evolve = (id: string) => {
    const from = displayName(getEncounter(run, id));
    const options = nextEvolutions(from);
    if (options.length === 1) update(id, { currentForm: options[0] });
    else if (options.length > 1) setPicker({ locationId: id, from, options });
  };

  // Infinite Fusion: the head and body evolve separately, each with the game's own evolutions.
  // The box holds what you have now, so evolving replaces the name in it.
  const evolvePart = (id: string, part: FusionPart) => {
    const from = getEncounter(run, id)[part];
    const evolutions = ifNextEvolutions(from);
    if (evolutions.length === 1) update(id, { [part]: evolutions[0].to });
    else if (evolutions.length > 1)
      setPicker({
        locationId: id,
        from,
        part,
        options: evolutions.map((e) => e.to),
        how: Object.fromEntries(evolutions.map((e) => [e.to, e.how])),
      });
  };

  return (
    <section className="card encounters-card">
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
          placeholder="Search locations and Pokémon…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className={`encounters ${fusions ? 'fusion' : 'compact'}`}>
          {/* Fixed column widths, so columns don't shift as rows change (Evolve buttons, long names). */}
          <colgroup>
            <col className="col-location" />
            {fusions ? (
              <>
                <col className="col-mon" />
                <col className="col-mon" />
              </>
            ) : (
              <col className="col-mon" />
            )}
            <col className={fusions ? 'col-types fusion' : 'col-types'} />
            <col className="col-status" />
            <col className="col-party" />
            <col className="col-clear" />
          </colgroup>
          <thead>
            {fusions ? (
              <tr>
                <th>Location</th>
                <th>Head</th>
                <th>Body</th>
                <th>Types</th>
                <th>Status</th>
                <th title={`Up to ${MAX_PARTY}, Alive only`}>Party</th>
                <th aria-label="Clear" />
              </tr>
            ) : (
              <tr>
                <th>Location</th>
                <th>Pokémon</th>
                <th>Types</th>
                <th>Status</th>
                <th title={`Up to ${MAX_PARTY}, Alive only`}>Party</th>
                <th aria-label="Clear" />
              </tr>
            )}
          </thead>
          <tbody>
            {visible.map((loc) => {
              const common = {
                loc,
                run,
                onUpdate: (changes: Partial<Encounter>) => update(loc.id, changes),
                onToggleParty: () => onChange(toggleParty(run, loc.id)),
                onClear: () => {
                  const enc = getEncounter(run, loc.id);
                  const what = [enc.pokemon, enc.body].map((n) => n.trim()).filter(Boolean).join(' + ');
                  if (confirm(`Clear ${loc.name}${what ? ` (${what})` : ''}? This empties the row.`)) {
                    onChange(clearEncounter(run, loc.id));
                  }
                },
                onRemove: () => {
                  if (confirm(`Remove "${loc.name}" and anything recorded there?`)) onChange(removeCustomLocation(run, loc.id));
                },
              };
              return fusions ? (
                <FusionRow key={loc.id} {...common} onEvolve={(part) => evolvePart(loc.id, part)} />
              ) : (
                <EmeraldRow
                  key={loc.id}
                  {...common}
                  duplicateOf={(duplicates[loc.id] ?? []).map(nameOf)}
                  onEvolve={() => evolve(loc.id)}
                />
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="muted center">
                  Nothing matches these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AddLocationForm regions={regions} onAdd={(r, n, note) => onChange(addCustomLocation(run, r, n, note))} />

      {picker && (
        <EvolutionPicker
          from={picker.from}
          options={picker.options}
          how={picker.how}
          fusion={!!picker.part}
          onClose={() => setPicker(null)}
          onPick={(name) => {
            update(picker.locationId, picker.part ? { [picker.part]: name } : { currentForm: name });
            setPicker(null);
          }}
        />
      )}
    </section>
  );
}

interface RowProps {
  loc: Location;
  run: Run;
  onUpdate: (changes: Partial<Encounter>) => void;
  onToggleParty: () => void;
  onClear: () => void;
  onRemove: () => void;
}

function ClearCell({ run, loc, onClear }: { run: Run; loc: Location; onClear: () => void }) {
  return (
    <td className="clear-cell">
      {hasEntry(run, loc.id) && (
        <button className="clear-btn" title={`Clear everything entered for ${loc.name}`} onClick={onClear}>
          Clear
        </button>
      )}
    </td>
  );
}

function LocationCell({ loc, onRemove }: { loc: Location; onRemove: () => void }) {
  return (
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
  );
}

function StatusCell({ enc, onUpdate }: { enc: Encounter; onUpdate: RowProps['onUpdate'] }) {
  return (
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
  );
}

function PartyCell({ run, loc, onToggleParty }: { run: Run; loc: Location; onToggleParty: () => void }) {
  const inParty = run.party.includes(loc.id);
  const enc = getEncounter(run, loc.id);
  return (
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
  );
}

function EmeraldRow({
  loc,
  run,
  duplicateOf,
  onUpdate,
  onToggleParty,
  onRemove,
  onClear,
  onEvolve,
}: RowProps & { duplicateOf: string[]; onEvolve: () => void }) {
  const enc = getEncounter(run, loc.id);
  const gone = enc.status === 'Dead' || enc.status === 'Failed';
  const current = displayName(enc);
  const evolved = !!enc.currentForm.trim();
  const unknown = !!enc.pokemon.trim() && !findPokemon(enc.pokemon);
  const badForm = evolved && isUnexpectedForm(enc.pokemon, enc.currentForm);
  const next = current ? nextEvolutions(current) : [];

  return (
    <tr className={gone ? 'gone' : undefined}>
      <LocationCell loc={loc} onRemove={onRemove} />
      <td>
        <div className="mon-cell">
          {current ? (
            <MatchupHover typing={typingOf(current)} stats={{ species: current }} className="sprite-hover" label={`${current}: matchups and base stats`}>
              <Sprite name={current} size={48} />
            </MatchupHover>
          ) : (
            <span className="sprite-slot" />
          )}
          <div className="mon-main">
            {evolved ? (
              <>
                <div className={`evolved-name ${badForm ? 'warn-text' : ''}`} title={badForm ? `Not an evolution of ${enc.pokemon}` : undefined}>
                  {enc.currentForm}
                  <button
                    className="link"
                    title={`Undo evolution (back to ${previousStage(enc.pokemon, enc.currentForm) || enc.pokemon})`}
                    onClick={() => onUpdate({ currentForm: previousStage(enc.pokemon, enc.currentForm) })}
                  >
                    ↶
                  </button>
                </div>
                <div className="muted small">Caught as {enc.pokemon}</div>
              </>
            ) : (
              <NameInput
                names={ALL_NAMES}
                value={enc.pokemon}
                placeholder="Not caught"
                aria-label={`Pokémon caught at ${loc.name}`}
                className={unknown ? 'warn' : undefined}
                title={unknown ? "Not in the Pokédex. That's allowed, but typing and evolutions won't work." : undefined}
                onChange={(pokemon) => onUpdate({ pokemon })}
              />
            )}
            {duplicateOf.length > 0 && (
              <div className="dupe" title="Same evolution line as another catch">
                Dupe of {duplicateOf.join(', ')}
              </div>
            )}
          </div>
          {/* Always the same space, so the name box is the same width with or without the button. */}
          <div className="evolve-slot">
            {next.length > 0 && (
              <button
                className="evolve-btn"
                title={next.length === 1 ? `Evolve into ${next[0]}` : `Evolve (${next.length} options)`}
                onClick={onEvolve}
              >
                Evolve
              </button>
            )}
          </div>
        </div>
      </td>
      <td>
        <PokemonTypes name={current} />
      </td>
      <StatusCell enc={enc} onUpdate={onUpdate} />
      <PartyCell run={run} loc={loc} onToggleParty={onToggleParty} />
      <ClearCell run={run} loc={loc} onClear={onClear} />
    </tr>
  );
}

function FusionRow({ loc, run, onUpdate, onToggleParty, onClear, onRemove, onEvolve }: RowProps & { onEvolve: (part: FusionPart) => void }) {
  const enc = getEncounter(run, loc.id);
  const gone = enc.status === 'Dead' || enc.status === 'Failed';
  return (
    <tr className={gone ? 'gone' : undefined}>
      <LocationCell loc={loc} onRemove={onRemove} />
      <td>
        <div className="mon-cell">
          {enc.pokemon.trim() ? <PartSprite name={enc.pokemon} /> : <span className="sprite-slot small" />}
          <NameInput
            names={IF_NAMES}
            spriteName={plainSpriteName}
            value={enc.pokemon}
            aria-label={`Head caught at ${loc.name}`}
            onChange={(pokemon) => onUpdate({ pokemon })}
          />
          <PartEvolveButton name={enc.pokemon} part="Head" onEvolve={() => onEvolve('pokemon')} />
        </div>
      </td>
      <td>
        <div className="mon-cell">
          {enc.body.trim() ? <PartSprite name={enc.body} /> : <span className="sprite-slot small" />}
          <NameInput
            names={IF_NAMES}
            spriteName={plainSpriteName}
            value={enc.body}
            placeholder="Unfused"
            aria-label={`Body caught at ${loc.name}`}
            onChange={(body) => onUpdate({ body })}
          />
          <PartEvolveButton name={enc.body} part="Body" onEvolve={() => onEvolve('body')} />
        </div>
      </td>
      <td>
        <div className="fusion-types">
          {enc.pokemon.trim() && enc.body.trim() && (
            <MatchupHover
              typing={fusionTyping(enc.pokemon, enc.body)}
              stats={fusionHoverStats(enc.pokemon, enc.body)}
              className="sprite-hover"
              label={`${fusionName(enc.pokemon, enc.body) || 'Fusion'}: matchups and base stats`}
            >
              <FusionSprite head={enc.pokemon} body={enc.body} size={56} />
            </MatchupHover>
          )}
          <div>
            {enc.body.trim() && fusionName(enc.pokemon, enc.body) && (
              <div className="fusion-name">{fusionName(enc.pokemon, enc.body)}</div>
            )}
            <PokemonTypes name={enc.pokemon} body={enc.body} fusion />
          </div>
        </div>
      </td>
      <StatusCell enc={enc} onUpdate={onUpdate} />
      <PartyCell run={run} loc={loc} onToggleParty={onToggleParty} />
      <ClearCell run={run} loc={loc} onClear={onClear} />
    </tr>
  );
}

/**
 * Evolve button beside a head or body box, shown when that Pokémon can evolve in
 * the game. The slot keeps its width either way, so the boxes stay the same size.
 */
function PartEvolveButton({ name, part, onEvolve }: { name: string; part: 'Head' | 'Body'; onEvolve: () => void }) {
  const evolutions = ifNextEvolutions(name);
  const title =
    evolutions.length === 1
      ? `Evolve ${part.toLowerCase()} into ${evolutions[0].to} (${evolutions[0].how.join(' or ')})`
      : `Evolve ${part.toLowerCase()} (${evolutions.length} options)`;
  return (
    <div className="evolve-slot">
      {evolutions.length > 0 && (
        <button className="evolve-btn" title={title} aria-label={`Evolve ${part.toLowerCase()} ${name.trim()}`} onClick={onEvolve}>
          Evolve
        </button>
      )}
    </div>
  );
}

/** A head or body sprite in an Infinite Fusion row; hovering it shows that Pokémon on its own. */
function PartSprite({ name }: { name: string }) {
  return (
    <MatchupHover typing={ifTypingOf(name)} stats={fusionHoverStats(name, '')} className="sprite-hover" label={`${name}: matchups and base stats`}>
      <Sprite name={plainSpriteName(name)} size={40} />
    </MatchupHover>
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
