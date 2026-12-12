export function scheduleIdleTask(
  task: () => void,
  options?: { timeout?: number; fallbackDelay?: number }
): () => void {
  if (typeof window === 'undefined') return () => {};

  const idleCallback = window.requestIdleCallback;
  if (typeof idleCallback === 'function') {
    const idleId = idleCallback(task, { timeout: options?.timeout ?? 1500 });
    return () => {
      if (typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }

  const timerId = globalThis.setTimeout(task, options?.fallbackDelay ?? 400);
  return () => globalThis.clearTimeout(timerId);
}
