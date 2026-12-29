/**
 * Lightweight in-memory TTL cache with stale-while-revalidate fallback
 * and in-flight request coalescing (prevents thundering herd on NASA/Wiki APIs).
 */

export interface CacheEntry<T> {
  value: T;
  createdAt: number;
  expiresAt: number;
  staleUntil: number;
}

export interface CachedFetchResult<T> {
  data: T;
  cacheStatus: 'HIT' | 'MISS' | 'STALE';
  cachedAt: string;
}

export class SmartCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private hits = 0;
  private misses = 0;
  private staleServed = 0;

  constructor(private readonly maxEntries = 250) {}

  private evictIfNeeded(): void {
    if (this.store.size <= this.maxEntries) return;
    const now = Date.now();
    // First remove expired entries
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.staleUntil) this.store.delete(key);
    }
    // If still full, evict oldest entries (Map preserves insertion order)
    while (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (!oldestKey) break;
      this.store.delete(oldestKey);
    }
  }

  get<T>(key: string): { value: T; fresh: boolean; createdAt: number } | null {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;
    const now = Date.now();
    if (now > entry.staleUntil) {
      this.store.delete(key);
      return null;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return {
      value: entry.value,
      fresh: now <= entry.expiresAt,
      createdAt: entry.createdAt,
    };
  }

  set<T>(key: string, value: T, ttlMs: number, staleTtlMs: number = ttlMs * 4): void {
    const now = Date.now();
    this.store.delete(key);
    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt: now + ttlMs,
      staleUntil: now + Math.max(ttlMs, staleTtlMs),
    });
    this.evictIfNeeded();
  }

  /**
   * Fetches through cache with in-flight deduplication and graceful stale fallback on error.
   */
  async getOrFetch<T>(
    key: string,
    ttlMs: number,
    staleTtlMs: number,
    fetcher: () => Promise<T>
  ): Promise<CachedFetchResult<T>> {
    const existing = this.get<T>(key);
    if (existing?.fresh) {
      this.hits++;
      return {
        data: existing.value,
        cacheStatus: 'HIT',
        cachedAt: new Date(existing.createdAt).toISOString(),
      };
    }

    // Reuse an already-running upstream request for the same key
    let pending = this.inflight.get(key) as Promise<T> | undefined;
    if (!pending) {
      pending = fetcher()
        .then((result) => {
          this.set(key, result, ttlMs, staleTtlMs);
          return result;
        })
        .finally(() => {
          this.inflight.delete(key);
        });
      this.inflight.set(key, pending);
    }

    try {
      const data = await pending;
      this.misses++;
      return {
        data,
        cacheStatus: 'MISS',
        cachedAt: new Date().toISOString(),
      };
    } catch (err) {
      // Serve stale data gracefully when upstream times out or rate-limits
      if (existing) {
        this.staleServed++;
        return {
          data: existing.value,
          cacheStatus: 'STALE',
          cachedAt: new Date(existing.createdAt).toISOString(),
        };
      }
      throw err;
    }
  }

  getStats() {
    return {
      entries: this.store.size,
      maxEntries: this.maxEntries,
      inflight: this.inflight.size,
      hits: this.hits,
      misses: this.misses,
      staleServed: this.staleServed,
    };
  }
}

export const apiCache = new SmartCache(300);
