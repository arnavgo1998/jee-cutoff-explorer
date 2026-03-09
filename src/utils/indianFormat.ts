export function formatRank(rank: number): string {
  return rank.toLocaleString('en-IN');
}

export function formatLPA(lpa: number): string {
  return `₹${lpa.toFixed(1)} LPA`;
}

export function formatFees(lakhs: number): string {
  return `₹${lakhs.toFixed(1)}L`;
}

export function formatPct(pct: number): string {
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${(pct * 100).toFixed(1)}%`;
}

export function rankDelta(studentRank: number, closingRank: number): string {
  const delta = closingRank - studentRank;
  if (delta > 0) return `${formatRank(delta)} ranks better than cutoff`;
  return `${formatRank(Math.abs(delta))} ranks above cutoff`;
}
