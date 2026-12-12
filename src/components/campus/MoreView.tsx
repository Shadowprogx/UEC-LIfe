import {
  ArrowLeft,
  Award,
  Bell,
  Calendar,
  LogOut,
  Moon,
  Sun,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export interface MoreViewProps {
  studentId: string;
  role: string;
  studentName: string;
  studentGroup: string;
  avatarUrl: string;
  onOpenNotifications: () => void;
  onNavigateTab: (
    tab: 'profile' | 'lectures' | 'assignments' | 'padel' | 'cafeteria' | 'campus-life'
  ) => void;
  onBack?: () => void;
  onSignOut: () => void;
}

const SNAPSHOT_STATS = [
  { icon: Award, value: '3.74', label: 'CGPA' },
  { icon: Calendar, value: '5', label: 'Courses' },
  { icon: UserCheck, value: '87.5%', label: 'Attendance' },
] as const;

export function MoreView({
  studentId,
  role,
  studentName,
  studentGroup,
  avatarUrl,
  onOpenNotifications,
  onNavigateTab,
  onBack,
  onSignOut,
}: MoreViewProps) {
  const { theme, isDark, setTheme } = useTheme();

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="px-5 pt-6 pb-4 flex items-center gap-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
          Student Hub
        </h1>
      </div>

      <div className="px-5 space-y-4">
        {/* Profile Summary Card (clickable to open My Profile) */}
        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          className="w-full text-left rounded-[18px] p-4 flex items-center gap-3.5 transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={studentName}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover shrink-0"
              style={{ border: '2px solid var(--border-tan)' }}
            />
          ) : (
            <div
              className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '2px solid var(--border-tan)',
                color: 'var(--text-accent)',
              }}
            >
              <User className="w-5 h-5" strokeWidth={1.9} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-sans font-bold text-[var(--text-primary)] truncate">
              {studentName}
            </h2>
            <p className="text-[11.5px] font-sans text-[var(--text-accent-muted)] tabular-nums">
              {role || 'Student'} • ID: {studentId} • Group {studentGroup}
            </p>
            <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
              Computer Science &amp; Information Technology
            </p>
          </div>
          <span className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] shrink-0">
            Edit
          </span>
        </button>

        {/* Academic Snapshot */}
        <div className="grid grid-cols-3 gap-2.5">
          {SNAPSHOT_STATS.map((stat, idx) => {
            const Icon = stat.icon;
            const isAccent = idx === 1;
            return (
              <div
                key={stat.label}
                className="rounded-[14px] p-3 text-center"
                style={{
                  backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                  border: isAccent
                    ? '1px solid var(--border-accent-card)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Icon className="w-4 h-4 text-[var(--text-accent)] mx-auto" />
                <p className="mt-1 text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                  {stat.value}
                </p>
                <p className="text-[10.5px] text-[var(--text-secondary)]">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Appearance / Dual-Theme Switcher Card */}
        <div
          className="rounded-[18px] p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
              Theme
            </h3>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-semibold"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-accent)',
              }}
            >
              {theme === 'light' ? 'Light Active' : 'Dark Active'}
            </span>
          </div>

          <div
            role="group"
            aria-label="Select theme mode"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-[14px]"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              border: '1px solid var(--border-color)',
            }}
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className="h-[40px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12px] font-sans font-bold transition-all cursor-pointer"
              style={
                theme === 'light'
                  ? {
                      backgroundColor: 'var(--pill-active-bg)',
                      color: 'var(--pill-active-text)',
                      boxShadow: 'var(--shadow-card)',
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Sun className="w-3.5 h-3.5 shrink-0" />
              <span>Light Mode</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className="h-[40px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12px] font-sans font-bold transition-all cursor-pointer"
              style={
                theme === 'dark'
                  ? {
                      backgroundColor: 'var(--pill-active-bg)',
                      color: 'var(--pill-active-text)',
                      boxShadow: 'var(--shadow-card)',
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Moon className="w-3.5 h-3.5 shrink-0" />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        {/* Quick Links */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-secondary)',
              border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>My Profile &amp; Photo</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-bold">Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('lectures')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Courses &amp; Slides</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('assignments')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-accent)',
              border: '1px solid var(--border-accent-card)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Assignments &amp; Deadlines</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('cafeteria')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Cafeteria Pickup Ordering</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('padel')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-accent)',
              border: '1px solid var(--border-accent-card)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span>Padel Courts Booking</span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Open</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--text-accent)]" />
              <span>Gmail Announcements</span>
            </span>
            <span className="text-[var(--text-accent)] text-[11px] font-semibold">
              Not Connected
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('campus-life')}
            className="w-full h-[46px] rounded-[14px] px-4 flex items-center justify-between text-[13px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card-accent)',
              border: '1px solid var(--border-accent-card)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <span className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--text-accent)]" />
              <span>Campus Life &amp; Events</span>
            </span>
            <span className="text-[var(--text-accent)] text-[11.5px] font-semibold">Explore</span>
          </button>
          <PWAInstallButton variant="card" />
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full h-[46px] rounded-[12px] font-sans font-semibold text-[13px] flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            border: '1px solid var(--status-danger-border)',
            color: 'var(--status-danger-text)',
          }}
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
