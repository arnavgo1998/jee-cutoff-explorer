import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryStore } from '../store/queryStore';
import { queryRank } from '../utils/rankIndex';
import { fetchJson } from '../utils/dataLoader';
import { ResultCard } from '../components/ResultCard/ResultCard';
import { FilterPanel } from '../components/FilterPanel/FilterPanel';
import type { AppIndex, InstituteType } from '../types';

export function Results() {
  const [searchParams] = useSearchParams();
  const { results, setResults } = useQueryStore();
  const [index, setIndex] = useState<AppIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ types: [] as InstituteType[], states: [] as string[], programs: [] as string[] });

  const rank = parseInt(searchParams.get('rank') || '0');
  const seat = searchParams.get('seat') || 'OPEN';
  const quota = searchParams.get('quota') || 'AI';
  const gen = searchParams.get('gen') || 'GN';

  useEffect(() => {
    fetchJson<AppIndex>('/data/index.json').then(setIndex).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!index || !rank) return;
    setLoading(true);
    const latestYear = index.latestYear ?? Math.max(...index.years);
    const latestRound = index.latestRound ?? 5;
    queryRank(rank, seat, quota, gen, latestYear, latestRound, index)
      .then(r => { setResults(r); setLoading(false); })
      .catch(() => setLoading(false));
  }, [index, rank, seat, quota, gen, setResults]);

  const filtered = useMemo(() => {
    return results.filter(r => {
      if (filters.types.length && !filters.types.includes(r.institute.type)) return false;
      if (filters.states.length && !filters.states.includes(r.institute.state)) return false;
      if (filters.programs.length && !filters.programs.includes(r.program.slug)) return false;
      return true;
    });
  }, [results, filters]);

  const safe = filtered.filter(r => r.classification === 'SAFE');
  const moderate = filtered.filter(r => r.classification === 'MODERATE');
  const reach = filtered.filter(r => r.classification === 'REACH');

  const availableStates = useMemo(() => [...new Set(results.map(r => r.institute.state))], [results]);
  const availablePrograms = useMemo(() => [...new Set(results.map(r => r.program.label))], [results]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-muted text-sm">Loading cutoff data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-xl font-bold text-text">Results for Rank {rank.toLocaleString('en-IN')}</h1>
          <span className="text-xs text-muted bg-surface px-2 py-1 rounded-full">{seat} · {quota} · {gen === 'GN' ? 'Gender Neutral' : 'Female Only'}</span>
        </div>
        <p className="text-sm text-muted">{filtered.length} programs across {new Set(filtered.map(r => r.institute.code)).size} institutes</p>
      </div>

      <div className="flex gap-6">
        {/* Filter sidebar */}
        <aside className="hidden lg:block w-52 flex-shrink-0">
          <div className="sticky top-20">
            <FilterPanel
              filters={filters}
              onChange={setFilters}
              availableStates={availableStates}
              availablePrograms={availablePrograms}
            />
          </div>
        </aside>

        {/* Results columns */}
        <div id="results-container" className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* SAFE */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-safe" />
              <span className="text-sm font-medium text-text">Safe</span>
              <span className="text-xs text-muted">({safe.length})</span>
            </div>
            <div className="space-y-3">
              {safe.slice(0, 50).map(r => (
                <ResultCard key={`${r.institute.code}:${r.program.slug}`} result={r} />
              ))}
              {safe.length === 0 && (
                <div className="text-center py-8 text-muted text-sm border border-dashed border-border rounded-xl">
                  No safe options found
                </div>
              )}
            </div>
          </div>

          {/* MODERATE */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-moderate" />
              <span className="text-sm font-medium text-text">Moderate</span>
              <span className="text-xs text-muted">({moderate.length})</span>
            </div>
            <div className="space-y-3">
              {moderate.slice(0, 80).map(r => (
                <ResultCard key={`${r.institute.code}:${r.program.slug}`} result={r} />
              ))}
              {moderate.length === 0 && (
                <div className="text-center py-8 text-muted text-sm border border-dashed border-border rounded-xl">
                  No moderate options found
                </div>
              )}
            </div>
          </div>

          {/* REACH */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-reach" />
              <span className="text-sm font-medium text-text">Reach</span>
              <span className="text-xs text-muted">({reach.length})</span>
            </div>
            <div className="space-y-3">
              {reach.slice(0, 50).map(r => (
                <ResultCard key={`${r.institute.code}:${r.program.slug}`} result={r} />
              ))}
              {reach.length === 0 && (
                <div className="text-center py-8 text-muted text-sm border border-dashed border-border rounded-xl">
                  No reach options found
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
