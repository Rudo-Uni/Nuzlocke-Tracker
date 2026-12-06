import { fusionTyping, typingOf } from '../lib/battle';

// Conventional type colours, used for badges and fusion bars.
export const TYPE_COLORS: Record<string, string> = {
  Normal: '#9fa19f', Fire: '#e62829', Water: '#2980ef', Electric: '#fac000', Grass: '#3fa129',
  Ice: '#3dcef3', Fighting: '#ff8000', Poison: '#9141cb', Ground: '#915121', Flying: '#81b9ef',
  Psychic: '#ef4179', Bug: '#91a119', Rock: '#afa981', Ghost: '#704170', Dragon: '#5060e1',
  Dark: '#624d4e', Steel: '#60a1b8', Fairy: '#ef70ef',
};

export function TypeBadge({ type }: { type: string }) {
  const label = type.replace(' (1/4)', '');
  const quarter = type.endsWith('(1/4)');
  return (
    <span className="type-badge" style={{ background: TYPE_COLORS[label] ?? '#666' }}>
      {label}
      {quarter && <span className="quarter"> ¼</span>}
    </span>
  );
}

/**
 * Both types of a Pokémon. For Infinite Fusion (`fusion`), uses the game's own
 * types and fuses head + body when a body is given.
 * Shows "?" when a name isn't in the Pokédex.
 */
export function PokemonTypes({ name, body = '', fusion = false }: { name: string; body?: string; fusion?: boolean }) {
  if (!name.trim()) return null;
  const mon = fusion ? fusionTyping(name, body) : typingOf(name);
  if (!mon) return <span className="unknown-type" title="Not in the Pokédex">?</span>;
  return (
    <span className="types">
      <TypeBadge type={mon.type1} />
      {mon.type2 && <TypeBadge type={mon.type2} />}
    </span>
  );
}
