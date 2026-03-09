import { useState, useEffect, useRef } from 'react';
import Fuse from 'fuse.js';
import type { Institute } from '../types';

export function useFuseSearch(institutes: Institute[]) {
  const fuseRef = useRef<Fuse<Institute> | null>(null);
  const [results, setResults] = useState<Institute[]>([]);

  useEffect(() => {
    if (institutes.length > 0) {
      fuseRef.current = new Fuse(institutes, {
        keys: ['name', 'short', 'state', 'city'],
        threshold: 0.3,
        minMatchCharLength: 2,
      });
    }
  }, [institutes]);

  const search = (query: string) => {
    if (!query || !fuseRef.current) {
      setResults([]);
      return;
    }
    setResults(fuseRef.current.search(query).map(r => r.item).slice(0, 8));
  };

  return { results, search };
}
