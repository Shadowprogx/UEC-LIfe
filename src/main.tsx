import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { AppErrorBoundary } from './components/ui/AppErrorBoundary';
import { initRuntimeDiagnostics } from './utils/diagnostics';
import { preloadAllAppImages } from './utils/preloadImages';
import { initTactileFeedback } from './utils/tactileFeedback';

// Register global error & Core Web Vitals diagnostics
initRuntimeDiagnostics();

// Recover cleanly if a stale dynamic module chunk is requested after an update
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
});

// Enable tactile press physics, pointer ripples, and mobile haptics on all buttons
initTactileFeedback();

// Kick off eager preloading & decoding of all app images immediately on startup
void preloadAllAppImages();

// Register auto-updating PWA Service Worker for safe static asset caching & offline resilience
if ('serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onRegisterError(error) {
        console.warn('[UEC Life] Service Worker registration skipped:', error);
      },
    });
  } catch {
    // Gracefully continue if running in a restricted iframe/WebView without SW support
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary fallbackTitle="UEC Life encountered an issue">
    <App />
  </AppErrorBoundary>
);
