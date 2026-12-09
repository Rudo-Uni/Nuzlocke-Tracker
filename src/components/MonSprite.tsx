import { plainSpriteName } from '../lib/infiniteFusion';
import { displayName } from '../lib/runs';
import type { Encounter } from '../lib/types';
import { FusionSprite } from './FusionSprites';
import { Sprite } from './Sprite';

/**
 * A caught Pokémon's picture. Fusions: the game's own sprite when the game
 * folder is connected, otherwise head + body side by side.
 */
export function MonSprite({ enc, fusions, size }: { enc: Encounter; fusions: boolean; size: number }) {
  if (!fusions) return <Sprite name={displayName(enc)} size={size} />;
  const part = Math.round(size * 0.8);
  return (
    <FusionSprite
      head={enc.pokemon}
      body={enc.body}
      size={size}
      fallback={
        enc.body.trim() ? (
          <>
            <Sprite name={plainSpriteName(enc.pokemon)} size={part} />
            <span className="fusion-plus">+</span>
            <Sprite name={plainSpriteName(enc.body)} size={part} />
          </>
        ) : (
          <Sprite name={plainSpriteName(enc.pokemon)} size={size} />
        )
      }
    />
  );
}
