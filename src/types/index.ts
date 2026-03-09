export type ExamType = 'jee-main' | 'jee-advanced' | 'neet';
export type Quota = 'AI' | 'HS' | 'OS' | 'ALL';
export type SeatType = 'OPEN' | 'OBC-NCL' | 'SC' | 'ST' | 'EWS' | 'OPEN-PwD' | 'OBC-NCL-PwD' | 'SC-PwD' | 'ST-PwD' | 'EWS-PwD';
export type Gender = 'GN' | 'FO';
export type Classification = 'SAFE' | 'MODERATE' | 'REACH';
export type InstituteType = 'IIT' | 'NIT' | 'IIIT' | 'GFTI';

export interface Institute {
  code: string;
  name: string;
  short: string;
  type: InstituteType;
  state: string;
  stateCode: string;
  nirfRank?: number;
  programs: string[];
  medianSalary?: number;    // LPA from NIRF
  placementPct?: number;    // % placed
  totalFees?: number;       // 4-year total in lakhs
  city?: string;
  website?: string;
}

export interface Program {
  slug: string;
  label: string;
  shortLabel: string;
  duration: number;         // years
}

export interface CutoffRow {
  y: number;                // year
  r: number;                // round
  prog: string;             // program slug
  progName: string;
  quota: Quota;
  seat: SeatType;
  gen: Gender;
  or: number;               // opening rank
  cr: number;               // closing rank
}

export interface RankIndexRow {
  cr: number;               // closing rank
  inst: string;             // institute code
  prog: string;             // program slug
  or: number;               // opening rank
}

export interface RankResult {
  institute: Institute;
  program: Program;
  closingRank: number;
  openingRank: number;
  classification: Classification;
  pctGap: number;
  trend: 'rising' | 'falling' | 'stable';
  trendData: { year: number; cr: number }[];
  quota?: string;
}

export interface QueryParams {
  rank: number;
  examType: ExamType;
  seatType: SeatType;
  quota: Quota;
  gender: Gender;
  year: number;
  round: number;
  showPwd: boolean;
}

export interface AppIndex {
  generatedAt: string;
  years: number[];
  latestYear?: number;
  latestRound?: number;
  institutes: Institute[];
  programs: Program[];
}
