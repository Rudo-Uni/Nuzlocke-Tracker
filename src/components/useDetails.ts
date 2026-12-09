import { useEffect, useState } from 'react';
import { loadDetails, type DetailsTable } from '../lib/speciesDetails';

// The Pokédex stats are a separate download: fetch it once, the first time something needs it.
let cache: DetailsTable | null = null;

/** The Pokédex stats and evolutions table, once loaded (null until then). `failed` if it couldn't load. */
export function useDetails(needed = true): { details: DetailsTable | null; failed: boolean } {
  const [details, setDetails] = useState(cache);
  const [failed, setFailed] = useState(false);
  const load = needed && !details;
  useEffect(() => {
    if (!load) return;
    let live = true;
    loadDetails()
      .then((d) => {
        cache = d;
        if (live) setDetails(d);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [load]);
  return { details, failed };
}
