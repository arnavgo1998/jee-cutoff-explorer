import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryStore } from '../../store/queryStore';
import type { SeatType, Quota, Gender, ExamType } from '../../types';

const SEAT_TYPES: { value: SeatType; label: string }[] = [
  { value: 'OPEN', label: 'General (OPEN)' },
  { value: 'OBC-NCL', label: 'OBC-NCL' },
  { value: 'EWS', label: 'EWS' },
  { value: 'SC', label: 'SC' },
  { value: 'ST', label: 'ST' },
  { value: 'OPEN-PwD', label: 'OPEN PwD' },
];

const EXAM_TYPES: { value: ExamType; label: string; desc: string }[] = [
  { value: 'jee-main', label: 'JEE Main', desc: 'NITs, IIITs, GFTIs' },
  { value: 'jee-advanced', label: 'JEE Advanced', desc: 'IITs only' },
];

export function RankForm() {
  const { query, setQuery } = useQueryStore();
  const navigate = useNavigate();
  const [rankInput, setRankInput] = useState(query.rank ? query.rank.toString() : '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rank = parseInt(rankInput.replace(/,/g, ''));
    if (!rank || rank < 1) return;
    setQuery({ rank });
    navigate(`/results?rank=${rank}&seat=${query.seatType}&quota=${query.quota}&gen=${query.gender}&exam=${query.examType}`);
  };

  const showQuota = query.examType === 'jee-main' && !['SC', 'ST'].includes(query.seatType);

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      {/* Exam Type */}
      <div className="flex gap-3 mb-6">
        {EXAM_TYPES.map(et => (
          <button
            key={et.value}
            type="button"
            onClick={() => setQuery({ examType: et.value })}
            className={`flex-1 py-3 px-4 rounded-xl border text-left transition-all ${
              query.examType === et.value
                ? 'border-accent bg-accent/10 text-text'
                : 'border-border bg-surface text-muted hover:border-border hover:text-text'
            }`}
          >
            <div className="font-medium text-sm">{et.label}</div>
            <div className="text-xs mt-0.5 opacity-70">{et.desc}</div>
          </button>
        ))}
      </div>

      {/* Rank Input */}
      <div className="mb-4">
        <label className="block text-xs text-muted mb-1.5 font-medium uppercase tracking-wider">
          Your Rank
        </label>
        <input
          type="text"
          value={rankInput}
          onChange={e => setRankInput(e.target.value)}
          placeholder="e.g. 25000"
          className="w-full bg-surface border border-border rounded-xl px-4 py-4 text-2xl font-mono text-text placeholder-muted/40 focus:outline-none focus:border-accent transition-colors"
          inputMode="numeric"
        />
      </div>

      {/* Category + Quota + Gender */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div>
          <label className="block text-xs text-muted mb-1.5 font-medium uppercase tracking-wider">Category</label>
          <select
            value={query.seatType}
            onChange={e => setQuery({ seatType: e.target.value as SeatType })}
            className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-text focus:outline-none focus:border-accent"
          >
            {SEAT_TYPES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {showQuota && (
          <div>
            <label className="block text-xs text-muted mb-1.5 font-medium uppercase tracking-wider">Quota</label>
            <select
              value={query.quota}
              onChange={e => setQuery({ quota: e.target.value as Quota })}
              className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-text focus:outline-none focus:border-accent"
            >
              <option value="ALL">All Quotas (recommended)</option>
              <option value="AI">AI — All India (IITs/IIITs)</option>
              <option value="HS">HS — Home State (NITs)</option>
              <option value="OS">OS — Other State (NITs)</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs text-muted mb-1.5 font-medium uppercase tracking-wider">Gender</label>
          <select
            value={query.gender}
            onChange={e => setQuery({ gender: e.target.value as Gender })}
            className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-text focus:outline-none focus:border-accent"
          >
            <option value="GN">Gender Neutral</option>
            <option value="FO">Female Only</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={!rankInput}
        className="w-full bg-accent hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-3.5 rounded-xl transition-colors text-sm"
      >
        Find Colleges
      </button>
    </form>
  );
}
