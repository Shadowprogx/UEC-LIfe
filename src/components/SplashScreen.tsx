import { useEffect } from 'react';
import { preloadAllAppImages } from '../utils/preloadImages';

interface SplashScreenProps {
  onComplete: () => void;
}

const AMBIENT_PARTICLES = [
  { id: 1, left: '16%', top: '24%', size: 3.5, delay: '0s', duration: '4.2s', gold: true },
  { id: 2, left: '82%', top: '20%', size: 3, delay: '0.6s', duration: '4.6s', gold: false },
  { id: 3, left: '74%', top: '46%', size: 3.5, delay: '0.25s', duration: '4.4s', gold: true },
  { id: 4, left: '22%', top: '72%', size: 2.5, delay: '0.9s', duration: '4s', gold: false },
] as const;

export function SplashScreen({ onComplete }: SplashScreenProps) {
  useEffect(() => {
    let cancelled = false;
    let minTimerId = 0;
    let maxTimerId = 0;

    const minDelay = new Promise<void>((resolve) => {
      minTimerId = window.setTimeout(resolve, 1350);
    });
    const maxCap = new Promise<void>((resolve) => {
      maxTimerId = window.setTimeout(resolve, 2600);
    });

    void Promise.all([minDelay, Promise.race([preloadAllAppImages(), maxCap])]).then(() => {
      if (!cancelled) onComplete();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(minTimerId);
      window.clearTimeout(maxTimerId);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onComplete();
      }}
      aria-label="Loading UEC Life, tap anywhere to continue"
      className="relative flex flex-col justify-between w-full min-h-screen min-h-dvh overflow-hidden cursor-pointer select-none focus:outline-none"
      style={{
        background:
          'linear-gradient(155deg, #101E52 0%, #17225A 28%, #221E60 56%, #331B66 78%, #4A1C70 100%)',
      }}
    >
      {/* Pure GPU CSS Soft Radial Glows (zero JS animation frames) */}
      <div
        aria-hidden="true"
        className="uec-splash-glow-a pointer-events-none absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(44, 76, 176, 0.42) 0%, rgba(28, 48, 120, 0.16) 44%, rgba(16, 30, 82, 0) 72%)',
        }}
      />

      <div
        aria-hidden="true"
        className="uec-splash-glow-b pointer-events-none absolute -bottom-24 -right-20 w-[400px] h-[400px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(112, 42, 166, 0.50) 0%, rgba(74, 28, 112, 0.22) 45%, rgba(51, 27, 102, 0) 72%)',
        }}
      />

      <div
        aria-hidden="true"
        className="uec-splash-halo pointer-events-none absolute top-[18vh] left-1/2 -translate-x-1/2 w-[320px] h-[220px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse, rgba(223, 208, 184, 0.16) 0%, rgba(114, 110, 180, 0.08) 45%, rgba(23, 34, 90, 0) 72%)',
        }}
      />

      {/* Lightweight GPU CSS Ambient Motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {AMBIENT_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="uec-splash-mote absolute rounded-full will-change-transform"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.gold ? '#E5D6BA' : '#9E9AE0',
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Top & Center University Logo */}
      <div className="relative z-10 flex flex-col items-center pt-[24vh] px-6 text-center">
        <div className="uec-splash-enter relative flex items-center justify-center will-change-transform">
          <img
            src="/assets/aistudio/uec_logo_official_d32b3238.png"
            alt="University of East Capital"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="uec-splash-float w-[248px] max-w-[72vw] h-auto object-contain select-none pointer-events-none will-change-transform"
          />
        </div>
      </div>

      {/* Lower-Middle Flowing Silk Lavender Wave & Champagne Gold Crescent */}
      <div className="relative z-10 w-full pointer-events-none my-auto pt-6 overflow-hidden">
        <svg
          viewBox="0 0 430 168"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="uec-splash-wave w-[104%] -ml-[2%] h-auto block will-change-transform"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="uecSilkWave" x1="0" y1="88" x2="430" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6563AD" stopOpacity="0.14" />
              <stop offset="48%" stopColor="#7C77C2" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#8E81CE" stopOpacity="0.36" />
            </linearGradient>
            <linearGradient id="uecGoldRibbon" x1="175" y1="120" x2="430" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#CBB692" stopOpacity="0.86" />
              <stop offset="55%" stopColor="#DECDA9" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#EADEC6" stopOpacity="1" />
            </linearGradient>
          </defs>

          <path
            d="M 0 102 C 102 126, 200 120, 298 68 C 354 38, 396 22, 430 18 L 430 68 C 374 72, 322 92, 256 122 C 166 158, 80 148, 0 126 Z"
            fill="#7570BD"
            fillOpacity="0.14"
          />
          <path
            d="M 0 88 C 95 114, 188 114, 286 62 C 345 31, 392 16, 430 12 L 430 62 C 378 64, 326 82, 265 110 C 175 148, 85 140, 0 118 Z"
            fill="url(#uecSilkWave)"
          />
          <path
            d="M 188 122 C 258 102, 336 60, 430 54 L 430 104 C 348 100, 270 112, 188 122 Z"
            fill="url(#uecGoldRibbon)"
          />
        </svg>
      </div>

      {/* Bottom GPU-Composited Loading Bar */}
      <div className="relative z-10 flex flex-col items-center pb-12 px-8">
        <span className="text-[13px] font-sans font-medium text-white/90 tracking-wide mb-2.5">
          Loading
        </span>
        <div
          className="relative w-[58%] max-w-[240px] h-[5px] rounded-full overflow-hidden"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          role="progressbar"
          aria-label="Loading application"
        >
          <div
            className="uec-splash-progress h-full w-full rounded-full origin-left will-change-transform"
            style={{
              background: 'linear-gradient(90deg, #D5C09D 0%, #EFE2C9 70%, #FFF7E8 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
