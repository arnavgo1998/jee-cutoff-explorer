import type { RankIndexRow, RankResult } from '../types';
import { classify, getPctGap } from './classify';
import { fetchJson } from './dataLoader';
import type { AppIndex } from '../types';

export function binarySearchLeft(rows: RankIndexRow[], rank: number): number {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid].cr < rank) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

async function fetchQuotaRows(
  seatType: string,
  quota: string,
  gender: string,
  year: number,
  round: number
): Promise<(RankIndexRow & { quota: string })[]> {
  const key = `${seatType}-${quota}-${gender}-${year}-r${round}`.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '');
  const latestKey = `${seatType}-${quota}-${gender}-latest`.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '');

  // Try specific year/round first, fall back to latest alias
  for (const url of [`/data/rank-index/${key}.json`, `/data/rank-index/${latestKey}.json`]) {
    try {
      const data = await fetchJson<{ rows: RankIndexRow[] }>(url);
      return data.rows.map(r => ({ ...r, quota }));
    } catch {
      continue;
    }
  }
  return [];
}

export async function queryRank(
  rank: number,
  seatType: string,
  quota: string,
  gender: string,
  _year: number,
  _round: number,
  index: AppIndex
): Promise<RankResult[]> {
  const latestYear = index.latestYear ?? Math.max(...index.years);
  const latestRound = index.latestRound ?? 5;

  // Determine which quotas to fetch
  const quotasToFetch = quota === 'ALL' ? ['AI', 'HS', 'OS'] : [quota];

  // Fetch all quota files in parallel
  const allRowSets = await Promise.all(
    quotasToFetch.map(q => fetchQuotaRows(seatType, q, gender, latestYear, latestRound))
  );

  // Merge and deduplicate — keep one entry per inst+prog (best = closest to student's rank)
  const merged = new Map<string, RankIndexRow & { quota: string }>();
  for (const rows of allRowSets) {
    for (const row of rows) {
      const key = `${row.inst}:${row.prog}`;
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, row);
      } else {
        // Keep the row whose closing rank is closest to student rank (most relevant)
        const existingGap = Math.abs(existing.cr - rank);
        const newGap = Math.abs(row.cr - rank);
        if (newGap < existingGap) merged.set(key, row);
      }
    }
  }

  const rows = Array.from(merged.values());
  const instituteMap = new Map(index.institutes.map(i => [i.code, i]));
  const programMap = new Map(index.programs.map(p => [p.slug, p]));

  const results: RankResult[] = [];

  for (const row of rows) {
    const pctGap = getPctGap(rank, row.cr);
    if (pctGap > 0.25) continue;

    const classification = classify(rank, row.cr);
    const institute = instituteMap.get(row.inst);
    const program = programMap.get(row.prog);
    if (!institute || !program) continue;

    results.push({
      institute,
      program,
      closingRank: row.cr,
      openingRank: row.or,
      classification,
      pctGap,
      trend: 'stable',
      trendData: [],
      quota: row.quota,
    });
  }

  return results.sort((a, b) => Math.abs(a.pctGap) - Math.abs(b.pctGap));
}
