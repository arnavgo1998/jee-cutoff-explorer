import nirfRaw from '../data/nirf.json';

const nirf = nirfRaw as Record<string, {
  medianSalary?: number;
  placementPct?: number;
  totalFees?: number;
  nirfRank?: number;
}>;

export function getNirfData(instCode: string) {
  // Try exact match, then partial match
  if (nirf[instCode]) return nirf[instCode];
  // Try matching by key parts
  for (const [key, val] of Object.entries(nirf)) {
    if (instCode.includes(key.split('-').slice(-1)[0]) || key.includes(instCode.split('-').slice(-1)[0])) {
      return val;
    }
  }
  return null;
}
