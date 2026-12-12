import { memo } from 'react';
import { Bell, User } from 'lucide-react';
import { UecLogo } from '../UecLogo';
import type { StudentProfile } from '../ProfileView';
import type { AppView } from './types';

interface HomeHeaderProps {
  isDark: boolean;
  studentId: string;
  role: string;
  profile: StudentProfile;
  unreadCount: number;
  showProfileMenu: boolean;
  onToggleProfileMenu: () => void;
  onNavigate: (view: AppView) => void;
  onOpenNotifications: () => void;
  onSignOut: () => void;
}

export const HomeHeader = memo(function HomeHeader({
  isDark,
  studentId,
  role,
  profile,
  unreadCount,
  showProfileMenu,
  onToggleProfileMenu,
  onNavigate,
  onOpenNotifications,
  onSignOut,
}: HomeHeaderProps) {
  return (
    <header
      className="relative flex flex-col h-[clamp(198px,28dvh,242px)] w-full text-white shrink-0 overflow-hidden"
      style={{
        background: isDark
          ? 'linear-gradient(180deg, rgba(11, 16, 52, 0.96) 0%, rgba(18, 23, 66, 0.80) 62%, rgba(13, 18, 56, 0) 100%)'
          : 'linear-gradient(180deg, #1D1E44 0%, #1D1E44 52%, rgba(29, 30, 68, 0.48) 78%, rgba(29, 30, 68, 0) 100%)',
      }}
    >
      {/* Feathered University Campus Photo */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.55) 16%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.55) 16%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)',
        }}
      >
        <div
          className="w-full h-full"
          style={{
            maskImage:
              'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.22) 18%, rgba(0,0,0,1) 40%, rgba(0,0,0,1) 91%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.22) 18%, rgba(0,0,0,1) 40%, rgba(0,0,0,1) 91%, rgba(0,0,0,0) 100%)',
          }}
        >
          <img
            src="/assets/aistudio/hero-2_2b4723cb.webp"
            alt="University of East Capital campus building"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[58%_48%]"
          />
        </div>
      </div>

      {/* Top Row: Compact UEC Logo on left, Student Info + Avatar + Bell on right */}
      <div className="relative z-30 flex items-center justify-between px-4 pt-2 pb-1">
        <UecLogo size="sm" />

        <div className="flex items-center gap-2.5">
          <div className="text-right leading-[1.22] font-sans drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)]">
            <div className="text-[10.5px] font-semibold text-white/95">
              <span className="text-white/75 font-medium">Name: </span>
              {profile.name}
            </div>
            <div className="text-[10.5px] font-semibold text-white/95 tabular-nums">
              <span className="text-white/75 font-medium">ID: </span>
              {studentId}
            </div>
            <div className="text-[10.5px] font-semibold text-white/95">
              <span className="text-white/75 font-medium">Group: </span>
              {profile.group}
            </div>
          </div>

          {/* Circular Student Portrait Avatar */}
          <div className="relative">
            <button
              type="button"
              onClick={onToggleProfileMenu}
              aria-label="Student profile menu"
              className="w-[38px] h-[38px] rounded-full overflow-hidden border border-white/25 bg-[#31214F] shrink-0 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8] cursor-pointer shadow-md"
            >
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-[18px] h-[18px] text-[#F5E2AC]" strokeWidth={1.9} />
              )}
            </button>

            {showProfileMenu && (
              <div className="uec-menu-pop absolute right-0 mt-2 w-44 rounded-xl bg-[#1D1E44] border border-white/20 shadow-xl py-1.5 z-50">
                <div className="px-3 py-1.5 border-b border-white/10 text-[11px] text-white/75">
                  {role} • ID {studentId}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('qr')}
                  className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  QR Scanner
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full text-left px-3 py-2 text-[12.5px] font-medium text-[#FCF3BF] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Sign out to Login
                </button>
              </div>
            )}
          </div>

          {/* Notification Bell Icon */}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Gmail Announcements"
            className="relative min-w-[34px] min-h-[38px] flex items-center justify-center text-white/90 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8] rounded-lg drop-shadow-[0_1px_4px_rgba(0,0,0,0.55)]"
          >
            <Bell className="w-[20px] h-[20px]" strokeWidth={1.85} />
            {unreadCount > 0 && (
              <span
                className="absolute top-[6px] right-[5px] w-[8px] h-[8px] rounded-full bg-[#22C55E] shadow-[0_0_6px_rgba(34,197,94,0.85)]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>

      {/* Hero Headline + College Logo & Faculty Lockup */}
      <div className="relative z-20 flex items-end justify-between gap-2 flex-1 px-4 pb-3">
        <div className="flex flex-col justify-center max-w-[185px]">
          <h1
            className="font-serif font-extrabold text-[clamp(20px,3dvh,25px)] leading-[1.06] tracking-[-0.01em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]"
            style={{ color: isDark ? '#F5E2AC' : '#F3E3C3' }}
          >
            Discover,
            <br />
            Explore &amp;
            <br />
            Learn
          </h1>

          <p className="mt-1.5 text-[10.5px] font-sans font-medium text-white/95 drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)]">
            Your Campus in Your Pocket
          </p>
        </div>

        {/* Faculty of Computer Science & AI Badge */}
        <div
          className="flex items-center gap-1.5 rounded-[12px] px-2 py-1.5 shrink-0"
          style={{
            backgroundColor: isDark
              ? 'rgba(18, 22, 58, 0.88)'
              : 'rgba(29, 30, 68, 0.90)',
            border: '1px solid rgba(245, 226, 172, 0.30)',
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
          }}
        >
          <img
            src="/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png"
            alt="UEC Computer Science & AI Logo"
            decoding="async"
            className="w-[32px] h-[32px] object-contain shrink-0 drop-shadow-[0_2px_5px_rgba(0,0,0,0.35)]"
          />
          <div className="leading-[1.12] text-left">
            <div className="text-[10px] font-sans font-bold tracking-[0.01em] text-white">
              Computer Science
            </div>
            <div
              className="text-[10px] font-sans font-extrabold tracking-[0.02em]"
              style={{ color: '#F5E2AC' }}
            >
              &amp; AI
            </div>
            <div
              className="mt-0.5 pt-0.5 text-[8.5px] font-sans font-semibold tracking-[0.02em] text-white/85"
              style={{ borderTop: '1px solid rgba(245, 226, 172, 0.24)' }}
            >
              Semester 1
            </div>
          </div>
        </div>
      </div>
    </header>
  );
});
