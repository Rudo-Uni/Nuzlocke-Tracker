import { useState } from 'react';
import { spriteUrl } from '../lib/data';

interface Props {
  name: string;
  /** Shown size in pixels (the source images are 96×96). */
  size?: number;
  className?: string;
}

/**
 * A Pokémon's sprite. Names that aren't in the Pokédex, or images that fail
 * to load (offline before first visit), show a "?" placeholder instead.
 */
export function Sprite({ name, size = 96, className }: Props) {
  const url = spriteUrl(name);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const style = { width: size, height: size };

  if (!url || failedUrl === url) {
    return (
      <span className={`sprite sprite-missing ${className ?? ''}`} style={style} title={name ? `No sprite for "${name}"` : undefined}>
        ?
      </span>
    );
  }
  return (
    <img
      className={`sprite ${className ?? ''}`}
      src={url}
      alt={name}
      title={name}
      style={style}
      onError={() => setFailedUrl(url)}
    />
  );
}
