import { useState, useEffect } from 'react';
import { useFuseSearch } from '../hooks/useFuseSearch';
import { TrendChart } from '../components/TrendChart/TrendChart';
import { fetchJson } from '../utils/dataLoader';
import { formatLPA, formatFees } from '../utils/indianFormat';
import type { Institute, AppIndex, CutoffRow } from '../types';

export function Compare() {
  const [selected, setSelected] = useState<Institute[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [index, setIndex] = useState<AppIndex | null>(null);
  const [cutoffsByInst, setCutoffsByInst] = useState<Record<string, CutoffRow[]>>({});
  const { results, search } = useFuseSearch(index?.institutes || []);

  useEffect(() => {
    fetchJson<AppIndex>('/data/index.json').then(setIndex).catch(() => {});
  }, []);

  const addInstitute = (inst: Institute) => {
    if (selected.find(s => s.code === inst.code)) return;
    if (selected.length >= 3) return;
    setSelected([...selected, inst]);
    setSearchQuery('');

    // Load cutoffs
    fetchJson<CutoffRow[]>(`/data/cutoffs/by-institute/${inst.code}.json`)
      .then(data => setCutoffsByInst(prev => ({ ...prev, [inst.code]: data })))
      .catch(() => {});
  };

  const removeInstitute = (code: string) => {
    setSelected(selected.filter(s => s.code !== code));
  };

  const getTrendData = (instCode: string) => {
    const cutoffs = cutoffsByInst[instCode] || [];
    return cutoffs
      .filter(r => r.prog === 'cse' && r.quota === 'AI' && r.seat === 'OPEN' && r.gen === 'GN' && r.r === 6)
      .map(r => ({ year: r.y, cr: r.cr, or: r.or }))
      .sort((a, b) => a.year - b.year);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text mb-2">Compare Institutes</h1>
      <p className="text-muted text-sm mb-8">Compare up to 3 institutes side by side</p>

      {selected.length < 3 && (
        <div className="mb-8 relative">
          <input
            type="text"
            placeholder="Search for an institute..."
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); search(e.target.value); }}
            className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-text placeholder-muted/40 focus:outline-none focus:border-accent"
          />
          {results.length > 0 && searchQuery && (
            <div className="absolute top-full mt-1 w-full bg-surface border border-border rounded-xl overflow-hidden z-10 shadow-lg">
              {results.map(inst => (
                <button
                  key={inst.code}
                  onClick={() => addInstitute(inst)}
                  className="w-full px-4 py-3 text-left hover:bg-surface-2 transition-colors border-b border-border/50 last:border-0"
                >
                  <div className="text-sm text-text font-medium">{inst.short || inst.name}</div>
                  <div className="text-xs text-muted">{inst.type} · {inst.state}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {selected.length === 0 && (
        <div className="text-center py-16 text-muted text-sm border border-dashed border-border rounded-xl">
          Search and add institutes to compare
        </div>
      )}

      {selected.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {selected.map(inst => (
            <div key={inst.code} className="bg-surface border border-border rounded-xl p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold text-text text-sm">{inst.short || inst.name}</div>
                  <div className="text-xs text-muted mt-0.5">{inst.type} · {inst.state}</div>
                </div>
                <button
                  onClick={() => removeInstitute(inst.code)}
                  className="text-xs text-muted hover:text-reach transition-colors ml-2"
                >
                  ×
                </button>
              </div>

              <div className="space-y-3 mb-4">
                {inst.nirfRank && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">NIRF Rank</span>
                    <span className="text-text font-medium">#{inst.nirfRank}</span>
                  </div>
                )}
                {inst.medianSalary && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Median CTC</span>
                    <span className="text-safe font-medium">{formatLPA(inst.medianSalary)}</span>
                  </div>
                )}
                {inst.placementPct && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Placement %</span>
                    <span className="text-text font-medium">{inst.placementPct}%</span>
                  </div>
                )}
                {inst.totalFees && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">4-yr Fees</span>
                    <span className="text-text font-medium">{formatFees(inst.totalFees)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-3">
                <div className="text-xs text-muted mb-2">CSE Closing Rank Trend</div>
                <TrendChart data={getTrendData(inst.code)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
