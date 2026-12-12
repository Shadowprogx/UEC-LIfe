import { memo } from 'react';
import { Calendar, Home, MapPin, Menu, QrCode, ScanLine } from 'lucide-react';
import type { AppView, BottomNavTab } from './types';

interface BottomNavBarProps {
  activeView: AppView;
  isDark: boolean;
  onNavigate: (tab: BottomNavTab) => void;
}

export const BottomNavBar = memo(function BottomNavBar({
  activeView,
  isDark,
  onNavigate,
}: BottomNavBarProps) {
  const isNavActive = (tab: BottomNavTab) => activeView === tab;

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 rounded-t-[26px] transition-colors duration-200"
      style={{
        backgroundColor: 'var(--nav-bg)',
        boxShadow: 'var(--nav-shadow)',
        borderTop: isDark ? '1px solid rgba(245, 226, 172, 0.14)' : 'none',
      }}
    >
      <div className="grid grid-cols-5 items-center h-[68px] px-2">
        {/* Home */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-current={isNavActive('home') ? 'page' : undefined}
          className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
        >
          {isNavActive('home') ? (
            <div
              className="uec-nav-pop rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
              style={{
                backgroundColor: 'var(--nav-active-bg)',
                color: 'var(--nav-active-text)',
              }}
            >
              <Home className="w-[19px] h-[19px]" strokeWidth={2.2} fill="currentColor" />
              <span className="mt-0.5 text-[10.5px] font-sans font-semibold leading-none">
                Home
              </span>
            </div>
          ) : (
            <div
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
              style={{ color: 'var(--nav-inactive-text)' }}
            >
              <Home className="w-[20px] h-[20px]" strokeWidth={1.95} />
              <span className="text-[9.5px] font-sans font-semibold leading-none">Home</span>
            </div>
          )}
        </button>

        {/* Schedule */}
        <button
          type="button"
          onClick={() => onNavigate('schedule')}
          aria-current={isNavActive('schedule') ? 'page' : undefined}
          className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
        >
          {isNavActive('schedule') ? (
            <div
              className="uec-nav-pop rounded-[18px] px-3.5 py-1.5 flex flex-col items-center justify-center shadow-sm"
              style={{
                backgroundColor: 'var(--nav-active-bg)',
                color: 'var(--nav-active-text)',
              }}
            >
              <Calendar className="w-[19px] h-[19px]" strokeWidth={2.2} />
              <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                Schedule
              </span>
            </div>
          ) : (
            <div
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
              style={{ color: 'var(--nav-inactive-text)' }}
            >
              <Calendar className="w-[20px] h-[20px]" strokeWidth={1.95} />
              <span className="text-[9.5px] font-sans font-semibold leading-none">Schedule</span>
            </div>
          )}
        </button>

        {/* Protruding Circular QR Scanner Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => onNavigate('qr')}
            aria-label="QR Scanner"
            aria-current={isNavActive('qr') ? 'page' : undefined}
            className={`w-[62px] h-[62px] -mt-6 rounded-full border-[4px] shadow-[0_4px_12px_rgba(29,30,68,0.22)] flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer focus:outline-none ${
              isNavActive('qr') ? 'ring-2 ring-black/20' : ''
            }`}
            style={{
              borderColor: 'var(--nav-scan-border)',
              backgroundColor: isNavActive('qr')
                ? isDark
                  ? '#F5E2AC'
                  : '#1D1E44'
                : 'var(--nav-scan-bg)',
              color: isNavActive('qr')
                ? isDark
                  ? '#171936'
                  : '#FAEEBE'
                : 'var(--nav-scan-text)',
              boxShadow: isDark
                ? '0 6px 18px rgba(4, 6, 22, 0.65), 0 0 0 1px rgba(245, 226, 172, 0.28)'
                : undefined,
            }}
          >
            {isNavActive('qr') ? (
              <ScanLine className="w-[22px] h-[22px]" strokeWidth={2.1} />
            ) : (
              <QrCode className="w-[22px] h-[22px]" strokeWidth={2} />
            )}
            <span className="text-[9px] font-sans font-bold leading-none tracking-wide">
              Scan
            </span>
          </button>
        </div>

        {/* Map */}
        <button
          type="button"
          onClick={() => onNavigate('map')}
          aria-current={isNavActive('map') ? 'page' : undefined}
          className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
        >
          {isNavActive('map') ? (
            <div
              className="uec-nav-pop rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
              style={{
                backgroundColor: 'var(--nav-active-bg)',
                color: 'var(--nav-active-text)',
              }}
            >
              <MapPin className="w-[19px] h-[19px]" strokeWidth={2.2} />
              <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                Map
              </span>
            </div>
          ) : (
            <div
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
              style={{ color: 'var(--nav-inactive-text)' }}
            >
              <MapPin className="w-[20px] h-[20px]" strokeWidth={1.95} />
              <span className="text-[9.5px] font-sans font-semibold leading-none">Map</span>
            </div>
          )}
        </button>

        {/* More */}
        <button
          type="button"
          onClick={() => onNavigate('more')}
          aria-current={isNavActive('more') ? 'page' : undefined}
          className="flex flex-col items-center justify-center cursor-pointer focus:outline-none"
        >
          {isNavActive('more') ? (
            <div
              className="uec-nav-pop rounded-[18px] px-4 py-1.5 flex flex-col items-center justify-center shadow-sm"
              style={{
                backgroundColor: 'var(--nav-active-bg)',
                color: 'var(--nav-active-text)',
              }}
            >
              <Menu className="w-[19px] h-[19px]" strokeWidth={2.2} />
              <span className="mt-0.5 text-[9.5px] font-sans font-semibold leading-none">
                More
              </span>
            </div>
          ) : (
            <div
              className="min-h-[48px] flex flex-col items-center justify-center gap-1 hover:opacity-75 transition-opacity"
              style={{ color: 'var(--nav-inactive-text)' }}
            >
              <Menu className="w-[20px] h-[20px]" strokeWidth={1.95} />
              <span className="text-[9.5px] font-sans font-semibold leading-none">More</span>
            </div>
          )}
        </button>
      </div>
    </nav>
  );
});
