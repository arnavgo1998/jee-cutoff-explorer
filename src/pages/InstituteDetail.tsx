import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchJson } from '../utils/dataLoader';
import { TrendChart } from '../components/TrendChart/TrendChart';
import { formatRank } from '../utils/indianFormat';
import type { CutoffRow } from '../types';

export function InstituteDetail() {
  const { code } = useParams<{ code: string }>();
  const [cutoffs, setCutoffs] = useState<CutoffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    fetchJson<CutoffRow[]>(`/data/cutoffs/by-institute/${code}.json`)
      .then(data => {
        setCutoffs(data);
        const programs = [...new Set(data.map(r => r.prog))];
        setSelectedProgram(programs[0] || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [code]);

  const programs = [...new Set(cutoffs.map(r => r.prog))];

  const trendData = selectedProgram
    ? cutoffs
        .filter(r => r.prog === selectedProgram && r.quota === 'AI' && r.seat === 'OPEN' && r.gen === 'GN' && r.r === 6)
        .map(r => ({ year: r.y, cr: r.cr, or: r.or }))
        .sort((a, b) => a.year - b.year)
    : [];

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (cutoffs.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link to="/" className="text-xs text-muted hover:text-text transition-colors mb-6 inline-block">← Back to Search</Link>
        <div className="text-center py-16">
          <div className="text-muted text-sm">No data available for institute code: {code}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <Link to="/" className="text-xs text-muted hover:text-text transition-colors mb-6 inline-block">← Back to Search</Link>

      <div className="mb-8">
        <div className="text-xs text-muted mb-1">Institute Code: {code}</div>
        <h1 className="text-2xl font-bold text-text">Institute Detail</h1>
      </div>

      {/* Program selector */}
      <div className="mb-6">
        <div className="text-xs text-muted uppercase tracking-wider font-medium mb-3">Select Program</div>
        <div className="flex flex-wrap gap-2">
          {programs.map(p => (
            <button
              key={p}
              onClick={() => setSelectedProgram(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedProgram === p
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border text-muted hover:text-text'
              }`}
            >
              {p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Trend Chart */}
      {selectedProgram && (
        <div className="bg-surface border border-border rounded-xl p-4 mb-6">
          <div className="text-sm font-medium text-text mb-4">
            Closing Rank Trend — {selectedProgram.toUpperCase()} (OPEN · AI · Gender Neutral · Round 6)
          </div>
          <TrendChart data={trendData} />
        </div>
      )}

      {/* Full Data Table */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <div className="text-sm font-medium text-text">Historical Cutoffs</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                {['Year', 'Round', 'Program', 'Quota', 'Category', 'Gender', 'Opening', 'Closing'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-muted font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cutoffs
                .filter(r => !selectedProgram || r.prog === selectedProgram)
                .sort((a, b) => b.y - a.y || b.r - a.r)
                .slice(0, 100)
                .map((row, i) => (
                  <tr key={i} className="border-b border-border/50 hover:bg-surface-2">
                    <td className="px-4 py-2 font-mono text-text">{row.y}</td>
                    <td className="px-4 py-2 text-muted">R{row.r}</td>
                    <td className="px-4 py-2 text-text">{row.prog?.toUpperCase()}</td>
                    <td className="px-4 py-2 text-muted">{row.quota}</td>
                    <td className="px-4 py-2 text-muted">{row.seat}</td>
                    <td className="px-4 py-2 text-muted">{row.gen}</td>
                    <td className="px-4 py-2 font-mono text-muted">{formatRank(row.or)}</td>
                    <td className="px-4 py-2 font-mono text-text font-medium">{formatRank(row.cr)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
