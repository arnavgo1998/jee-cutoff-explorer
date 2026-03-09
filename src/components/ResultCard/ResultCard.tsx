import { Link } from 'react-router-dom';
import { useQueryStore } from '../../store/queryStore';
import { classificationConfig } from '../../utils/classify';
import { formatRank, formatLPA, formatFees } from '../../utils/indianFormat';
import { getNirfData } from '../../utils/nirfData';
import type { RankResult } from '../../types';

interface Props {
  result: RankResult;
}

export function ResultCard({ result }: Props) {
  const { toggleShortlist, isShortlisted } = useQueryStore();
  const key = `${result.institute.code}:${result.program.slug}`;
  const saved = isShortlisted(key);
  const config = classificationConfig[result.classification];

  const gapPct = Math.abs(result.pctGap * 100);
  const isBetter = result.pctGap < 0;

  const nirfData = getNirfData(result.institute.code);
  const medianSalary = result.institute.medianSalary ?? nirfData?.medianSalary;
  const totalFees = result.institute.totalFees ?? nirfData?.totalFees;
  const nirfRank = result.institute.nirfRank ?? nirfData?.nirfRank;

  return (
    <div className={`group relative bg-surface border rounded-xl p-4 transition-all hover:border-accent/40 ${config.border}`}>
      {/* Classification badge */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full ${config.bg} ${config.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
            {config.label}
          </span>
          {result.quota && result.quota !== 'AI' && (
            <span className="text-xs text-muted bg-surface-2 px-1.5 py-0.5 rounded font-mono">
              {result.quota}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {result.trend !== 'stable' && (
            <span className={`text-xs ${result.trend === 'rising' ? 'text-reach' : 'text-safe'}`}>
              {result.trend === 'rising' ? '↑ Harder' : '↓ Easier'}
            </span>
          )}
          <button
            onClick={() => toggleShortlist(key)}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
              saved ? 'bg-accent text-white' : 'bg-surface-2 text-muted hover:text-text'
            }`}
          >
            {saved ? '★' : '☆'}
          </button>
        </div>
      </div>

      {/* College + Branch */}
      <Link to={`/institute/${result.institute.code}`}>
        <div className="flex items-baseline gap-2">
          <h3 className="font-semibold text-text text-sm leading-tight group-hover:text-accent transition-colors">
            {result.institute.short || result.institute.name}
          </h3>
          {nirfRank && (
            <span className="text-xs text-muted">NIRF #{nirfRank}</span>
          )}
        </div>
        <p className="text-xs text-muted mt-0.5">{result.program.label}</p>
      </Link>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-border">
        <div>
          <div className="text-xs text-muted mb-0.5">Closing Rank</div>
          <div className="font-mono text-sm text-text">{formatRank(result.closingRank)}</div>
        </div>
        <div>
          <div className="text-xs text-muted mb-0.5">Gap</div>
          <div className={`font-mono text-sm font-medium ${isBetter ? 'text-safe' : 'text-reach'}`}>
            {isBetter ? '-' : '+'}{gapPct.toFixed(1)}%
          </div>
        </div>
        <div>
          {medianSalary ? (
            <>
              <div className="text-xs text-muted mb-0.5">Median CTC</div>
              <div className="text-sm text-text">₹{medianSalary.toFixed(1)}L</div>
            </>
          ) : totalFees ? (
            <>
              <div className="text-xs text-muted mb-0.5">4yr Fees</div>
              <div className="text-sm text-text">₹{totalFees.toFixed(1)}L</div>
            </>
          ) : (
            <>
              <div className="text-xs text-muted mb-0.5">Type</div>
              <div className="text-sm text-text">{result.institute.type}</div>
            </>
          )}
        </div>
      </div>

      {/* Rank bar */}
      <div className="mt-3">
        <div className="h-1 bg-surface-2 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${config.dot}`}
            style={{ width: `${Math.min(100, Math.max(5, isBetter ? 100 - gapPct * 2 : 50 - gapPct))}%` }}
          />
        </div>
        <p className="text-xs text-muted mt-1">
          {isBetter
            ? `Your rank is ${formatRank(Math.abs(result.closingRank - Math.round(result.closingRank * (1 + result.pctGap))))} better than cutoff`
            : `${formatRank(Math.abs(Math.round(result.closingRank * (1 + result.pctGap)) - result.closingRank))} ranks above cutoff`}
        </p>
      </div>
    </div>
  );
}
