/**
 * Resilient HTTP client prepared for future backend API integration & Android WebView wrapper.
 * Supports request deduplication, TTL response caching, AbortController timeouts, and
 * exponential backoff retries without leaking sensitive data into localStorage.
 */

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  cacheTtlMs?: number;
  dedupeKey?: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export function invalidateApiCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

function waitWithSignal(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    if (signal) {
      const onAbort = () => {
        window.clearTimeout(timer);
        reject(new DOMException('Request aborted', 'AbortError'));
      };
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

export async function resilientFetchJson<T>(
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    timeoutMs = 10_000,
    retries = 2,
    cacheTtlMs = 0,
    dedupeKey,
    signal: externalSignal,
    ...fetchInit
  } = options;

  const method = (fetchInit.method || 'GET').toUpperCase();
  const key = dedupeKey || `${method}:${url}`;

  if (method === 'GET' && cacheTtlMs > 0) {
    const cached = memoryCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
  }

  if (method === 'GET' && inFlightRequests.has(key)) {
    return inFlightRequests.get(key) as Promise<T>;
  }

  const execute = async (): Promise<T> => {
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

      const handleExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) {
          window.clearTimeout(timeoutId);
          throw new DOMException('Request aborted', 'AbortError');
        }
        externalSignal.addEventListener('abort', handleExternalAbort, { once: true });
      }

      try {
        const res = await fetch(url, {
          ...fetchInit,
          signal: controller.signal,
        });

        if (!res.ok) {
          const retryable = res.status >= 500 || res.status === 429;
          if (retryable && attempt < retries) {
            throw new Error(`HTTP ${res.status}`);
          }
          throw new Error(`Request failed with status ${res.status}`);
        }

        const data = (await res.json()) as T;

        if (method === 'GET' && cacheTtlMs > 0) {
          memoryCache.set(key, {
            value: data,
            expiresAt: Date.now() + cacheTtlMs,
          });
        }

        return data;
      } catch (err) {
        lastError = err;
        if (externalSignal?.aborted || attempt >= retries) {
          throw err;
        }
        const backoffMs = Math.min(2000, 250 * 2 ** attempt);
        await waitWithSignal(backoffMs, externalSignal);
      } finally {
        window.clearTimeout(timeoutId);
        if (externalSignal) {
          externalSignal.removeEventListener('abort', handleExternalAbort);
        }
      }
    }

    throw lastError;
  };

  const promise = execute().finally(() => {
    inFlightRequests.delete(key);
  });

  if (method === 'GET') {
    inFlightRequests.set(key, promise);
  }

  return promise;
}
