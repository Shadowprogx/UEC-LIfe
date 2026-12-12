/**
 * Global native-feeling tactile feedback engine for UEC Life.
 * Provides size-adaptive spring press physics, localized pointer-originated ripples
 * (rendered in a non-intrusive fixed overlay layer so component DOM/layouts are never mutated),
 * and subtle mobile haptic vibration on supported Android devices.
 */

const INTERACTIVE_SELECTOR = 'button, a[href], [role="button"]';
const MIN_PRESS_DURATION_MS = 115;
const RELEASE_ANIMATION_MS = 230;
const RIPPLE_FALLBACK_MS = 520;

let initialized = false;
let rippleLayer: HTMLDivElement | null = null;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getRippleLayer(): HTMLDivElement {
  if (rippleLayer && document.body.contains(rippleLayer)) {
    return rippleLayer;
  }
  const existing = document.getElementById('uec-ripple-layer') as HTMLDivElement | null;
  if (existing) {
    rippleLayer = existing;
    return existing;
  }
  const layer = document.createElement('div');
  layer.id = 'uec-ripple-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
  document.body.appendChild(layer);
  rippleLayer = layer;
  return layer;
}

function isDisabledControl(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return true;
  }
  if (el.dataset.noTactile !== undefined || el.closest('[data-no-tactile]')) {
    return true;
  }
  return false;
}

function parseRgb(colorStr: string): [number, number, number, number] | null {
  const match = colorStr.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i
  );
  if (!match) return null;
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] !== undefined ? Number(match[4]) : 1,
  ];
}

function getRippleColor(el: HTMLElement, computedBg: string): string {
  const isDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark';
  const rgba = parseRgb(computedBg);

  if (rgba && rgba[3] > 0.25) {
    // Relative luminance check to pick high-clarity ripple contrast on any button color
    const luminance = (0.299 * rgba[0] + 0.587 * rgba[1] + 0.114 * rgba[2]) / 255;
    if (luminance < 0.48) {
      // Dark-filled button (e.g. royal plum or navy): luminous warm champagne highlight
      return 'rgba(255, 248, 226, 0.34)';
    }
    // Light/gold-filled button: crisp royal indigo ink press
    return 'rgba(29, 30, 58, 0.18)';
  }

  // Transparent / glass button
  return isDarkTheme ? 'rgba(245, 226, 172, 0.26)' : 'rgba(51, 32, 82, 0.16)';
}

function triggerHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore on browsers that disallow or omit vibration
  }
}

function spawnRipple(el: HTMLElement, clientX: number, clientY: number): void {
  if (prefersReducedMotion()) return;

  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return;
  // Skip full-viewport modal backdrop divs if they happen to have role="button"
  if (rect.width > window.innerWidth * 0.95 && rect.height > window.innerHeight * 0.65) {
    return;
  }

  const computed = window.getComputedStyle(el);
  const layer = getRippleLayer();

  const mask = document.createElement('div');
  mask.style.position = 'fixed';
  mask.style.left = `${rect.left}px`;
  mask.style.top = `${rect.top}px`;
  mask.style.width = `${rect.width}px`;
  mask.style.height = `${rect.height}px`;
  mask.style.borderRadius = computed.borderRadius || '12px';
  mask.style.overflow = 'hidden';
  mask.style.pointerEvents = 'none';

  const wave = document.createElement('span');
  const diameter = Math.max(rect.width, rect.height) * 2.15;
  const relX = clientX - rect.left;
  const relY = clientY - rect.top;

  wave.className = 'uec-ripple-wave';
  wave.style.width = `${diameter}px`;
  wave.style.height = `${diameter}px`;
  wave.style.left = `${relX - diameter / 2}px`;
  wave.style.top = `${relY - diameter / 2}px`;
  wave.style.background = getRippleColor(el, computed.backgroundColor);

  mask.appendChild(wave);
  layer.appendChild(mask);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    mask.remove();
  };

  wave.addEventListener('animationend', cleanup, { once: true });
  window.setTimeout(cleanup, RIPPLE_FALLBACK_MS);
}

function computePressScale(rect: DOMRect): string {
  const maxDim = Math.max(rect.width, rect.height);
  if (maxDim <= 96) return '0.92';
  if (maxDim <= 240) return '0.955';
  return '0.974';
}

function applyPressPhysics(el: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};

  const rect = el.getBoundingClientRect();
  // Avoid scaling huge full-screen backdrops
  if (rect.width > window.innerWidth * 0.95 && rect.height > window.innerHeight * 0.65) {
    return () => {};
  }

  el.style.setProperty('--uec-press-scale', computePressScale(rect));
  el.classList.remove('uec-tactile-release');
  el.classList.add('uec-tactile-down');

  const pressedAt = performance.now();
  let released = false;

  const finishPress = () => {
    if (released) return;
    released = true;

    const elapsed = performance.now() - pressedAt;
    const remaining = Math.max(0, MIN_PRESS_DURATION_MS - elapsed);

    window.setTimeout(() => {
      el.classList.remove('uec-tactile-down');
      el.classList.add('uec-tactile-release');
      window.setTimeout(() => {
        el.classList.remove('uec-tactile-release');
      }, RELEASE_ANIMATION_MS);
    }, remaining);
  };

  return finishPress;
}

export function initTactileFeedback(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  document.addEventListener(
    'pointerdown',
    (event: PointerEvent) => {
      // Ignore right-clicks / secondary buttons on mouse
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      const target = event.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!interactive || isDisabledControl(interactive)) return;

      triggerHaptic();
      spawnRipple(interactive, event.clientX, event.clientY);
      const release = applyPressPhysics(interactive);

      const handleRelease = () => {
        release();
        window.removeEventListener('pointerup', handleRelease);
        window.removeEventListener('pointercancel', handleRelease);
        interactive.removeEventListener('pointerleave', handleRelease);
      };

      window.addEventListener('pointerup', handleRelease, { once: true });
      window.addEventListener('pointercancel', handleRelease, { once: true });
      interactive.addEventListener('pointerleave', handleRelease, { once: true });
    },
    { passive: true, capture: true }
  );

  // Keyboard activation feedback (Enter / Space)
  document.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      const active = document.activeElement as HTMLElement | null;
      if (!active || !active.matches(INTERACTIVE_SELECTOR) || isDisabledControl(active)) return;

      const rect = active.getBoundingClientRect();
      spawnRipple(active, rect.left + rect.width / 2, rect.top + rect.height / 2);
      const release = applyPressPhysics(active);
      window.setTimeout(release, MIN_PRESS_DURATION_MS);
    },
    { passive: true }
  );
}
