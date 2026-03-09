import type { Classification } from '../types';

export function classify(studentRank: number, closingRank: number): Classification {
  const pctGap = (studentRank - closingRank) / closingRank;
  if (pctGap <= -0.15) return 'SAFE';
  if (pctGap <= 0.10) return 'MODERATE';
  return 'REACH';
}

export function getTrend(crHistory: number[]): 'rising' | 'falling' | 'stable' {
  if (crHistory.length < 2) return 'stable';
  const recent = crHistory.slice(-3);
  const slope = recent[recent.length - 1] - recent[0];
  if (slope < -500) return 'rising';   // rank getting smaller = more competitive = rising difficulty
  if (slope > 500) return 'falling';   // rank getting bigger = easier
  return 'stable';
}

export function getPctGap(studentRank: number, closingRank: number): number {
  return (studentRank - closingRank) / closingRank;
}

export const classificationConfig = {
  SAFE: {
    label: 'Safe',
    color: 'text-safe',
    bg: 'bg-safe/10',
    border: 'border-safe/30',
    dot: 'bg-safe',
  },
  MODERATE: {
    label: 'Moderate',
    color: 'text-moderate',
    bg: 'bg-moderate/10',
    border: 'border-moderate/30',
    dot: 'bg-moderate',
  },
  REACH: {
    label: 'Reach',
    color: 'text-reach',
    bg: 'bg-reach/10',
    border: 'border-reach/30',
    dot: 'bg-reach',
  },
};
