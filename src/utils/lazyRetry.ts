import { ComponentType, lazy, LazyExoticComponent } from 'react';

/**
 * Wraps a dynamic import factory with automatic retry + backoff so transient
 * network hiccups or dev-server reloads never break lazy route transitions.
 */
export async function importWithRetry<T>(
  importer: () => Promise<T>,
  retries = 2,
  delayMs = 400
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await importer();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => window.setTimeout(resolve, delayMs * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

/**
 * React.lazy wrapper powered by importWithRetry.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(() => importWithRetry(importer));
}

/**
 * Safely warms a lazy chunk in the background without ever emitting
 * an unhandled promise rejection if the network is offline or busy.
 */
export function prefetchSafely(importer: () => Promise<unknown>): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  importer().catch(() => {
    // Silently skip background prefetch errors; real navigation uses importWithRetry
  });
}
