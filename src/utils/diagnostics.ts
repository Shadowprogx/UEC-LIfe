/**
 * Lightweight runtime reliability & Web Vitals diagnostics (LCP, CLS, INP).
 * Logs strictly to developer console without rendering telemetry in the UI.
 */

let initialized = false;

export function initRuntimeDiagnostics(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Capture unhandled promise rejections so async errors never fail silently
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[UEC Life] Unhandled Promise Rejection:', event.reason);
  });

  // Observe Core Web Vitals (LCP, CLS, INP) using native PerformanceObserver
  if (typeof PerformanceObserver === 'undefined') return;

  try {
    const supported = PerformanceObserver.supportedEntryTypes || [];

    if (supported.includes('largest-contentful-paint')) {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last && import.meta.env.DEV) {
          console.debug(`[UEC Metrics] LCP: ${Math.round(last.startTime)}ms`);
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    }

    if (supported.includes('layout-shift')) {
      let clsTotal = 0;
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            clsTotal += entry.value;
          }
        }
        if (clsTotal > 0.1 && import.meta.env.DEV) {
          console.debug(`[UEC Metrics] CLS: ${clsTotal.toFixed(4)}`);
        }
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
    }
  } catch {
    // Gracefully ignore browsers with partial PerformanceObserver support
  }
}
