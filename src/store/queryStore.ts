import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { QueryParams, RankResult, Quota } from '../types';

interface QueryStore {
  query: QueryParams;
  results: RankResult[];
  shortlist: string[];  // "instCode:progSlug"
  setQuery: (q: Partial<QueryParams>) => void;
  setResults: (r: RankResult[]) => void;
  toggleShortlist: (key: string) => void;
  isShortlisted: (key: string) => boolean;
}

const defaultQuery: QueryParams = {
  rank: 0,
  examType: 'jee-main',
  seatType: 'OPEN',
  quota: 'ALL' as Quota,
  gender: 'GN',
  year: 2024,
  round: 5,
  showPwd: false,
};

export const useQueryStore = create<QueryStore>()(
  persist(
    (set, get) => ({
      query: defaultQuery,
      results: [],
      shortlist: [],
      setQuery: (q) => set((s) => ({ query: { ...s.query, ...q } })),
      setResults: (results) => set({ results }),
      toggleShortlist: (key) => set((s) => ({
        shortlist: s.shortlist.includes(key)
          ? s.shortlist.filter(k => k !== key)
          : [...s.shortlist, key]
      })),
      isShortlisted: (key) => get().shortlist.includes(key),
    }),
    { name: 'jee-query-store' }
  )
);
