import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchJson } from '../utils/dataLoader';
import { TrendChart } from '../components/TrendChart/TrendChart';
import { formatRank } from '../utils/indianFormat';
import { useQueryStore } from '../store/queryStore';
import type { CutoffRow } from '../types';

const PROGRAM_NAMES: Record<string, string> = {
  cse: 'Computer Science & Engineering',
  it: 'Information Technology',
  ee: 'Electrical Engineering',
  ece: 'Electronics & Communication Engg',
  me: 'Mechanical Engineering',
  ce: 'Civil Engineering',
  ch: 'Chemical Engineering',
  ep: 'Engineering Physics',
  mac: 'Mathematics & Computing',
  mme: 'Metallurgical & Materials Engg',
  ae: 'Aerospace Engineering',
  bt: 'Biotechnology',
  pi: 'Production & Industrial Engg',
  min: 'Mining Engineering',
  arch: 'Architecture',
  ds: 'Data Science & AI',
  ai: 'Artificial Intelligence',
  na: 'Naval Architecture & Ocean Engg',
  oe: 'Ocean Engineering',
  geo: 'Geological Technology',
  gpt: 'Geophysical Technology',
  es: 'Engineering Science',
  ms: 'Materials Science',
  ise: 'Industrial & Systems Engineering',
  env: 'Environmental Engineering',
  en: 'Energy Engineering',
  eco: 'Economics',
  ma: 'Mathematics',
  ph: 'Physics',
  cy: 'Chemistry',
  stat: 'Statistics',
  bio: 'Biological Sciences',
  tex: 'Textile Engineering',
  cer: 'Ceramic Engineering',
  pol: 'Polymer Science & Engineering',
  rub: 'Rubber Technology',
  inst: 'Instrumentation Engineering',
  gt: 'Geological Technology',
  btmtim: 'B.Tech + M.Tech (Integrated)',
  feat: 'Future Emerging Areas & Technology',
};

export function InstituteDetail() {
  const { code } = useParams<{ code: string }>();
  const { query } = useQueryStore();
  const [cutoffs, setCutoffs] = useState<CutoffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedRound, setSelectedRound] = useState<number>(5);
  const [selectedQuota, setSelectedQuota] = useState<string>('all');
  const [selectedSeat, setSelectedSeat] = useState<string>('OPEN');

  useEffect(() => {
    if (!code) return;
    setLoading(true);
    fetchJson<CutoffRow[]>(`/data/cutoffs/by-institute/${code}.json`)
      .then(data => {
        setCutoffs(data);
        const programs = [...new Set(data.map(r => r.prog))];
        setSelectedProgram(programs[0] || null);
        // Auto-select round: prefer 6, else 5
        const rounds = [...new Set(data.map(r => r.r))];
        setSelectedRound(rounds.includes(6) ? 6 : Math.max(...rounds));
        // Auto-select quota: prefer AI if available else first
        const quotas = [...new Set(data.map(r => r.quota))];
        setSelectedQuota(quotas.includes('AI') ? 'AI' : (quotas[0] || 'all'));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [code]);

  const programs = useMemo(() => [...new Set(cutoffs.map(r => r.prog))].sort(), [cutoffs]);
  const availableYears = useMemo(() => [...new Set(cutoffs.map(r => r.y))].sort((a, b) => a - b), [cutoffs]);
  const availableQuotas = useMemo(() => [...new Set(cutoffs.map(r => r.quota))].sort(), [cutoffs]);
  const availableSeatTypes = useMemo(() => [...new Set(cutoffs.map(r => r.seat))].sort(), [cutoffs]);

  const trendData = useMemo(() => {
    if (!selectedProgram) return [];
    return cutoffs
      .filter(r =>
        r.prog === selectedProgram &&
        r.r === selectedRound &&
        r.seat === selectedSeat &&
        r.gen === 'GN' &&
        (selectedQuota === 'all' || r.quota === selectedQuota)
      )
      .map(r => ({ year: r.y, cr: r.cr, or: r.or }))
      .sort((a, b) => a.year - b.year);
  }, [cutoffs, selectedProgram, selectedRound, selectedSeat, selectedQuota]);

  const tableRows = useMemo(() => {
    return cutoffs
      .filter(r => {
        if (selectedProgram && r.prog !== selectedProgram) return false;
        if (selectedYear !== 'all' && r.y !== selectedYear) return false;
        if (selectedQuota !== 'all' && r.quota !== selectedQuota) return false;
        if (selectedSeat !== 'all' && r.seat !== selectedSeat) return false;
        return true;
      })
      .sort((a, b) => b.y - a.y || b.r - a.r);
  }, [cutoffs, selectedProgram, selectedYear, selectedQuota, selectedSeat]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (cutoffs.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <p className="text-muted">No data found for this institute.</p>
        <Link to="/" className="text-accent text-sm mt-4 inline-block">← Back to search</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Back */}
      <Link to="/" className="text-xs text-muted hover:text-text transition-colors mb-4 inline-block">← Back to search</Link>

      <div className="mb-8">
        <h1 className="text-xl font-bold text-text capitalize">{code?.replace(/-/g, ' ')}</h1>
        <p className="text-sm text-muted mt-0.5">{cutoffs.length.toLocaleString('en-IN')} cutoff records · {availableYears[0]}–{availableYears[availableYears.length - 1]}</p>
      </div>

      {/* Program selector */}
      <div className="mb-6">
        <div className="text-xs text-muted uppercase tracking-wider font-medium mb-2">Branch</div>
        <div className="flex flex-wrap gap-2 mb-2">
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
        {/* Program legend */}
        {selectedProgram && PROGRAM_NAMES[selectedProgram] && (
          <div className="text-xs text-accent bg-accent/5 border border-accent/20 px-3 py-1.5 rounded-lg inline-block">
            <span className="font-mono font-medium">{selectedProgram.toUpperCase()}</span>
            <span className="text-muted mx-1.5">→</span>
            {PROGRAM_NAMES[selectedProgram]}
          </div>
        )}
      </div>

      {/* Filters row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div>
          <div className="text-xs text-muted mb-1 font-medium">Quota</div>
          <select value={selectedQuota} onChange={e => setSelectedQuota(e.target.value)}
            className="w-full bg-surface border border-border rounded-lg px-2 py-2 text-xs text-text focus:outline-none focus:border-accent">
            <option value="all">All Quotas</option>
            {availableQuotas.map(q => <option key={q} value={q}>{q}</option>)}
          </select>
        </div>
        <div>
          <div className="text-xs text-muted mb-1 font-medium">Category</div>
          <select value={selectedSeat} onChange={e => setSelectedSeat(e.target.value)}
            className="w-full bg-surface border border-border rounded-lg px-2 py-2 text-xs text-text focus:outline-none focus:border-accent">
            {availableSeatTypes.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <div className="text-xs text-muted mb-1 font-medium">Round (chart)</div>
          <select value={selectedRound} onChange={e => setSelectedRound(Number(e.target.value))}
            className="w-full bg-surface border border-border rounded-lg px-2 py-2 text-xs text-text focus:outline-none focus:border-accent">
            {[1, 2, 3, 4, 5, 6].map(r => <option key={r} value={r}>Round {r}</option>)}
          </select>
        </div>
        <div>
          <div className="text-xs text-muted mb-1 font-medium">Year (table)</div>
          <select value={selectedYear} onChange={e => setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="w-full bg-surface border border-border rounded-lg px-2 py-2 text-xs text-text focus:outline-none focus:border-accent">
            <option value="all">All Years</option>
            {availableYears.slice().reverse().map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Trend Chart */}
      {selectedProgram && (
        <div className="bg-surface border border-border rounded-xl p-4 mb-6">
          <div className="text-sm font-medium text-text mb-1">
            Closing Rank Trend — <span className="text-accent">{selectedProgram.toUpperCase()}</span>
            <span className="text-muted text-xs ml-2">({selectedSeat} · {selectedQuota === 'all' ? 'All Quotas' : selectedQuota} · GN · R{selectedRound})</span>
          </div>
          {trendData.length > 0 ? (
            <TrendChart data={trendData} studentRank={query.rank} />
          ) : (
            <div className="h-48 flex items-center justify-center text-muted text-sm">
              No data for this combination — try changing quota or round
            </div>
          )}
        </div>
      )}

      {/* Data Table */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="text-sm font-medium text-text">Historical Cutoffs</div>
          <div className="text-xs text-muted">{tableRows.length.toLocaleString('en-IN')} records</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                {['Year', 'Rnd', 'Branch', 'Quota', 'Category', 'Gender', 'Opening', 'Closing'].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-muted font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.slice(0, 200).map((row, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-surface-2">
                  <td className="px-3 py-2 font-mono text-text">{row.y}</td>
                  <td className="px-3 py-2 text-muted">R{row.r}</td>
                  <td className="px-3 py-2">
                    <span className="font-mono text-accent text-xs">{row.prog?.toUpperCase()}</span>
                    {PROGRAM_NAMES[row.prog] && (
                      <span className="text-muted ml-1.5 hidden md:inline">{PROGRAM_NAMES[row.prog]}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-muted">{row.quota}</td>
                  <td className="px-3 py-2 text-muted">{row.seat}</td>
                  <td className="px-3 py-2 text-muted">{row.gen === 'GN' ? 'All' : 'Female'}</td>
                  <td className="px-3 py-2 font-mono text-muted">{formatRank(row.or)}</td>
                  <td className="px-3 py-2 font-mono text-text font-medium">{formatRank(row.cr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tableRows.length > 200 && (
            <div className="px-4 py-3 text-xs text-muted border-t border-border">
              Showing 200 of {tableRows.length.toLocaleString('en-IN')} records — use filters to narrow down
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
