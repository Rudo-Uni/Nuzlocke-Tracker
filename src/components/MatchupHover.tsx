import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { attackOf, matchupOf, type Typing } from '../lib/battle';
import { TypeBadge } from './TypeBadge';

const GAP = 8;

/**
 * Wraps a party card: hovering it (or focusing it with the keyboard) shows the
 * Pokémon's weaknesses, resistances and what its types hit hard.
 */
export function MatchupHover({ typing, className, children }: { typing: Typing | null; className: string; children: ReactNode }) {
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
            <MatchupDetails typing={typing} />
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
    <div className="matchup-cols">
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
