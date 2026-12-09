import { useEffect, useState } from 'react';
import { loadDetails, loadFormStats, type StatsData } from '../lib/speciesDetails';

// The Pokédex stats are a separate download: fetch them once, the first time something needs them.
let cache: StatsData | null = null;

/**
 * Base stats for every species and alternate form, once loaded (null until
 * then). `failed` if they couldn't load.
 */
export function useStatsData(needed = true): { data: StatsData | null; failed: boolean } {
  const [data, setData] = useState(cache);
  const [failed, setFailed] = useState(false);
  const load = needed && !data;
  useEffect(() => {
    if (!load) return;
    let live = true;
    Promise.all([loadDetails(), loadFormStats()])
      .then(([details, forms]) => {
        cache = { details, forms };
        if (live) setData(cache);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [load]);
  return { data, failed };
}
