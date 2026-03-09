const cache = new Map<string, Promise<unknown>>();

export function fetchJson<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then(r => {
      if (!r.ok) throw new Error(`Failed to fetch ${url}: ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(url) as Promise<T>;
}

export function prefetch(url: string) {
  fetchJson(url).catch(() => {});
}
