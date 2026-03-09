import { useState, useEffect } from 'react';
import { fetchJson } from '../utils/dataLoader';
import type { CutoffRow } from '../types';

export function useInstituteData(code: string | undefined) {
  const [cutoffs, setCutoffs] = useState<CutoffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    setLoading(true);
    setError(null);
    fetchJson<CutoffRow[]>(`/data/cutoffs/by-institute/${code}.json`)
      .then(data => {
        setCutoffs(data);
        setLoading(false);
      })
      .catch(() => {
        setError('No data available for this institute.');
        setLoading(false);
      });
  }, [code]);

  return { cutoffs, loading, error };
}
