import { useEffect, useLayoutEffect, useMemo, useRef, useState, type InputHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Sprite } from './Sprite';

const MAX_RESULTS = 50;

/** Names matching a search: exact first, then starting with it, then a word starting with it, then containing it. */
export function matchNames(names: readonly string[], query: string, max = MAX_RESULTS): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const exact: string[] = [];
  const starts: string[] = [];
  const word: string[] = [];
  const contains: string[] = [];
  for (const n of names) {
    const l = n.toLowerCase();
    if (l === q) exact.push(n);
    else if (l.startsWith(q)) starts.push(n);
    else if (l.includes(` ${q}`) || l.includes(`(${q}`) || l.includes(`-${q}`)) word.push(n);
    else if (l.includes(q)) contains.push(n);
  }
  return [...exact, ...starts, ...word, ...contains].slice(0, max);
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'list'> & {
  value: string;
  onChange: (value: string) => void;
  /** Names to suggest. */
  names: readonly string[];
  /** Name to show the sprite for (e.g. the plain species for an Infinite Fusion name). */
  spriteName?: (name: string) => string;
};

/**
 * A text input with a Pokémon suggestion list: type to filter, click or use
 * the arrow keys and Enter to pick, Escape to close. Anything can still be
 * typed (names that aren't in the list are allowed).
 */
export function NameInput({ value, onChange, names, spriteName = (n) => n, className, onKeyDown, onBlur, ...rest }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState<{ left: number; top: number; width: number; maxHeight: number; above: boolean } | null>(null);

  const results = useMemo(() => (open ? matchNames(names, value) : []), [open, names, value]);
  // Nothing to show when the only match is what's already typed.
  const showing = open && results.length > 0 && !(results.length === 1 && results[0] === value);

  // Place the list under the input (above it if there's no room), and follow it when anything scrolls.
  useLayoutEffect(() => {
    if (!showing) return;
    const measure = () => {
      const r = input.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 8;
      const above = r.top - 8;
      const flip = below < 200 && above > below;
      setPlace({
        left: r.left,
        top: flip ? r.top - 4 : r.bottom + 4,
        width: Math.max(r.width, 220),
        maxHeight: Math.min(320, flip ? above : below),
        above: flip,
      });
    };
    measure();
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
    };
  }, [showing]);

  useEffect(() => setActive(0), [value]);

  // Keep the highlighted name in view.
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  return (
    <>
      <input
        {...rest}
        ref={input}
        className={className}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={showing}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onBlur={(e) => {
          setOpen(false);
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!showing) return setOpen(true);
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActive((a) => (a + step + results.length) % results.length);
          } else if (e.key === 'Enter' && showing) {
            e.preventDefault();
            pick(results[active]);
          } else if (e.key === 'Escape' && showing) {
            e.preventDefault();
            setOpen(false);
          }
          onKeyDown?.(e);
        }}
      />
      {showing &&
        createPortal(
          <ul
            ref={list}
            className={`name-list${place?.above ? ' above' : ''}`}
            role="listbox"
            style={
              place
                ? { left: place.left, top: place.top, width: place.width, maxHeight: place.maxHeight }
                : { visibility: 'hidden' }
            }
            // Keep focus in the input while clicking the list.
            onMouseDown={(e) => e.preventDefault()}
          >
            {results.map((name, i) => (
              <li
                key={name}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : undefined}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(name)}
              >
                <Sprite key={name} name={spriteName(name)} size={32} />
                <span>{name}</span>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
