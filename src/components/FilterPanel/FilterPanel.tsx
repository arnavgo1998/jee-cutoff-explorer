import type { InstituteType } from '../../types';

interface FilterState {
  types: InstituteType[];
  states: string[];
  programs: string[];
}

interface Props {
  filters: FilterState;
  onChange: (f: FilterState) => void;
  availableStates: string[];
  availablePrograms: string[];
}

export function FilterPanel({ filters, onChange, availableStates, availablePrograms }: Props) {
  const toggleType = (t: InstituteType) => {
    const types = filters.types.includes(t)
      ? filters.types.filter(x => x !== t)
      : [...filters.types, t];
    onChange({ ...filters, types });
  };

  const TYPES: InstituteType[] = ['IIT', 'NIT', 'IIIT', 'GFTI'];

  return (
    <div className="space-y-5">
      {/* Institute Type */}
      <div>
        <div className="text-xs text-muted uppercase tracking-wider font-medium mb-2">Institute Type</div>
        <div className="flex flex-wrap gap-2">
          {TYPES.map(t => (
            <button
              key={t}
              onClick={() => toggleType(t)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                filters.types.includes(t) || filters.types.length === 0
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border text-muted hover:text-text'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* State */}
      {availableStates.length > 0 && (
        <div>
          <div className="text-xs text-muted uppercase tracking-wider font-medium mb-2">State</div>
          <select
            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent"
            value={filters.states[0] || ''}
            onChange={e => onChange({ ...filters, states: e.target.value ? [e.target.value] : [] })}
          >
            <option value="">All States</option>
            {availableStates.sort().map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      {/* Program */}
      {availablePrograms.length > 0 && (
        <div>
          <div className="text-xs text-muted uppercase tracking-wider font-medium mb-2">Branch</div>
          <select
            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent"
            value={filters.programs[0] || ''}
            onChange={e => onChange({ ...filters, programs: e.target.value ? [e.target.value] : [] })}
          >
            <option value="">All Branches</option>
            {availablePrograms.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
