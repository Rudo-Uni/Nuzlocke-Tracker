import { idealSwaps, suggestSwaps, type Member, type WeakChange } from '../lib/balance';
import { TypeBadge } from './TypeBadge';

/** Swap suggestions under the party weakness check: who to swap out for a boxed Pokémon. */
export function BalancePanel({ party, box }: { party: Member[]; box: Member[] }) {
  if (party.length < 2) return null;
  const swaps = suggestSwaps(party, box);
  const ideal = swaps.length ? [] : idealSwaps(party);

  // Party members with the same types as the one swapped out work just as well (Pidgeot or Fearow).
  const alsoOut = (out: Member) =>
    party.filter(
      (m) =>
        m.id !== out.id &&
        [m.typing.type1, m.typing.type2 ?? ''].sort().join() === [out.typing.type1, out.typing.type2 ?? ''].sort().join(),
    );
  const outName = (out: Member) => (
    <>
      <strong>{out.name}</strong>
      {alsoOut(out).map((m) => (
        <span key={m.id}>
          {' '}
          or <strong>{m.name}</strong>
        </span>
      ))}
    </>
  );

  return (
    <div className="balance">
      <h3>Balance the party</h3>
      {swaps.length > 0 ? (
        <ul className="balance-list">
          {swaps.map((s) => (
            <li key={`${s.out.id}-${s.in.id}`}>
              <div>
                Swap {outName(s.out)} for <strong>{s.in.name}</strong>{' '}
                <span className="types">
                  <TypeBadge type={s.in.typing.type1} />
                  {s.in.typing.type2 && <TypeBadge type={s.in.typing.type2} />}
                </span>
              </div>
              <Changes changes={s.changes} />
            </li>
          ))}
        </ul>
      ) : ideal.length > 0 ? (
        <>
          <p className="small">Nothing in your box balances the party better. These types would:</p>
          <ul className="balance-list">
            {ideal.map((s) => (
              <li key={`${s.type1}-${s.type2}`}>
                <div>
                  <span className="types">
                    <TypeBadge type={s.type1} />
                    {s.type2 && <TypeBadge type={s.type2} />}
                  </span>{' '}
                  <span className="muted">(e.g. {s.example})</span> instead of {outName(s.out)}
                </div>
                <Changes changes={s.changes} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="muted small">Your party's types are already well balanced.</p>
      )}
      <p className="muted small">Types only: levels, moves and abilities aren't counted.</p>
    </div>
  );
}

function Changes({ changes }: { changes: WeakChange[] }) {
  if (!changes.length) return <div className="muted small">Fewer 4× weaknesses and better coverage.</div>;
  return (
    <div className="balance-changes">
      {changes.map((c) => (
        <span key={c.type} className={`balance-change ${c.to < c.from ? 'better' : 'worse'}`} title={`Party members weak to ${c.type}: ${c.from} → ${c.to}`}>
          {c.type} {c.from}→{c.to}
        </span>
      ))}
    </div>
  );
}
