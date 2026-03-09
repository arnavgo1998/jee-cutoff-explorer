import { useState, useCallback } from 'react';
import { useQueryStore } from '../store/queryStore';
import { queryRank } from '../utils/rankIndex';
import type { AppIndex } from '../types';

export function useRankQuery(index: AppIndex | null) {
  const { query, setResults } = useQueryStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async () => {
    if (!index || !query.rank) return;
    setLoading(true);
    setError(null);
    try {
      const results = await queryRank(
        query.rank,
        query.seatType,
        query.quota,
        query.gender,
        query.year,
        query.round,
        index
      );
      setResults(results);
    } catch (e) {
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [index, query, setResults]);

  return { search, loading, error };
}
