import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { attackOf, matchupOf, type Typing } from '../lib/battle';
import { fusionStats } from '../lib/infiniteFusion';
import { findSpecies, loadDetails, type DetailsTable } from '../lib/speciesDetails';
import { StatBars } from './StatBars';
import { TypeBadge } from './TypeBadge';

/**
 * Where a hover card's base stats come from: a main-series species (looked up in
 * the Pokédex stats, loaded on first use), or numbers worked out already (Infinite
 * Fusion's own stats and fusions), with an optional note under them.
 */
export type HoverStats = { species: string } | { stats: number[] | null; note?: string };

/** Infinite Fusion stats for a card: the game's own numbers, combined the game's way for a fusion. */
export function fusionHoverStats(head: string, body: string): HoverStats {
  return {
    stats: fusionStats(head, body),
    note: body.trim() ? 'Fusion: the head leads HP, Sp. Atk and Sp. Def; the body leads Attack, Defense and Speed.' : undefined,
  };
}

const GAP = 8;

/**
 * Wraps a party card or a sprite: hovering it (or focusing it with the keyboard)
 * shows the Pokémon's weaknesses, resistances, what its types hit hard and,
 * when given, its base stats.
 */
export function MatchupHover({
  typing,
  stats,
  className,
  label,
  children,
}: {
  typing: Typing | null;
  stats?: HoverStats;
  className: string;
  /** Accessible name, for wrappers (like a sprite) that have no text of their own. */
  label?: string;
  children: ReactNode;
}) {
  const card = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);

  // Place the card below the Pokémon (above when there's no room), kept inside the window.
  useLayoutEffect(() => {
    if (!open || !card.current || !pop.current) return;
    const c = card.current.getBoundingClientRect();
    const p = pop.current.getBoundingClientRect();
    let top = c.bottom + GAP;
    if (top + p.height > window.innerHeight - GAP && c.top - GAP - p.height >= GAP) top = c.top - GAP - p.height;
    const centred = c.left + c.width / 2 - p.width / 2;
    const left = Math.max(GAP, Math.min(centred, window.innerWidth - p.width - GAP));
    setPlace({ top, left });
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const show = () => typing && setOpen(true);
  const hide = () => {
    setOpen(false);
    setPlace(null);
  };

  return (
    <div
      ref={card}
      className={className}
      tabIndex={typing ? 0 : undefined}
      aria-label={typing ? label : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && hide()}
    >
      {children}
      {open &&
        typing &&
        createPortal(
          <div
            ref={pop}
            className="matchup-pop"
            role="tooltip"
            style={place ? { top: place.top, left: place.left } : { top: 0, left: 0, visibility: 'hidden' }}
          >
            <div className="matchup-cols">
              <MatchupDetails typing={typing} />
              {stats && <StatsColumn stats={stats} />}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function MatchupDetails({ typing }: { typing: Typing }) {
  const d = matchupOf(typing);
  const a = attackOf(typing);
  const quarter = d.resists.filter((t) => t.endsWith('(1/4)')).map((t) => t.replace(' (1/4)', ''));
  const half = d.resists.filter((t) => !t.endsWith('(1/4)'));
  return (
    <>
      <div className="matchup-col">
        <h3>When it's hit</h3>
        <Group title="Weak 4× to" types={d.weak4x} tone="bad" />
        <Group title="Weak 2× to" types={d.weak2x} tone="bad" />
        <Group title="Resists ½× from" types={half} />
        <Group title="Resists ¼× from" types={quarter} />
        <Group title="Immune to" types={d.immune} />
        {!d.weak4x.length && !d.weak2x.length && <p className="muted small">No weaknesses.</p>}
      </div>
      <div className="matchup-col">
        <h3>Its types attacking</h3>
        <Group title="Deals 2× to" types={a.x2} tone="good" />
        <Group title="Deals ½× to" types={a.half} />
        <Group title="No effect on" types={a.none} />
      </div>
    </>
  );
}

// Main-series stats are a separate download; start it once, the first time a card needs it.
let detailsCache: DetailsTable | null = null;

function StatsColumn({ stats }: { stats: HoverStats }) {
  const [details, setDetails] = useState(detailsCache);
  const [failed, setFailed] = useState(false);
  const needsDetails = 'species' in stats && !details;
  useEffect(() => {
    if (!needsDetails) return;
    let live = true;
    loadDetails()
      .then((d) => {
        detailsCache = d;
        if (live) setDetails(d);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [needsDetails]);

  let values: number[] | null = null;
  let note: string | undefined;
  let missing = 'Base stats unknown.';
  if ('species' in stats) {
    const sp = findSpecies(stats.species);
    if (!sp) missing = 'No base stats for this form.';
    else if (failed) missing = "Couldn't load base stats.";
    else if (!details) missing = 'Loading…';
    else values = details[sp.id]?.stats ?? null;
  } else {
    values = stats.stats;
    note = stats.note;
  }

  return (
    <div className="matchup-col stats-col">
      <h3>Base stats</h3>
      {values ? <StatBars stats={values} compact /> : <p className="muted small">{missing}</p>}
      {values && note && <p className="muted small stats-note">{note}</p>}
    </div>
  );
}

function Group({ title, types, tone }: { title: string; types: string[]; tone?: 'bad' | 'good' }) {
  if (!types.length) return null;
  return (
    <div className="matchup-group">
      <div className={`matchup-title${tone ? ` ${tone}` : ''}`}>{title}</div>
      <div className="matchup-badges">
        {types.map((t) => (
          <TypeBadge key={t} type={t} />
        ))}
      </div>
    </div>
  );
}
