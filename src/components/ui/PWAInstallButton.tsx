import { memo, useState } from 'react';
import { ChevronRight, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'row' | 'card';
}

export const PWAInstallButton = memo(function PWAInstallButton({
  variant = 'card',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Suppress automatically when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  // Only show when browser supports install prompt or on iOS Safari
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      if (installing) return;
      setInstalling(true);
      try {
        await install();
      } finally {
        setInstalling(false);
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'row' ? (
        <button
          type="button"
          onClick={handleClick}
          disabled={installing}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-60"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                color: 'var(--text-accent)',
              }}
            >
              {isIOS ? <Smartphone className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                Install UEC Life App
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={installing}
          className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-60"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-tan)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <span className="flex items-center gap-2">
            <Download className="w-4 h-4 text-[var(--text-accent)]" />
            <span>Install UEC Life App</span>
          </span>
          <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">
            {installing ? 'Installing...' : isIOS ? 'Guide' : 'Install'}
          </span>
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install UEC Life on iOS"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-5"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-[22px] p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-serif font-bold text-[var(--text-primary)]">
                Install UEC Life on iPhone
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close installation guide"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:opacity-80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed">
              <li className="flex items-start gap-2">
                <Share className="w-4 h-4 text-[var(--text-accent)] shrink-0 mt-0.5" />
                <span>
                  1. Tap the <strong className="text-[var(--text-primary)]">Share</strong> button in
                  Safari&apos;s toolbar.
                </span>
              </li>
              <li>
                2. Scroll down and choose{' '}
                <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
              </li>
              <li>
                3. Tap <strong className="text-[var(--text-primary)]">Add</strong> to launch UEC
                Life full-screen like an app.
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-10 rounded-[12px] text-[12.5px] font-sans font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
});
