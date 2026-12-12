import { memo, useMemo } from 'react';
import {
  ChevronRight,
  ClipboardCheck,
  Clock,
  Coffee,
  FolderOpen,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Sun,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import {
  FACULTY_TAS,
  FacultyMemberProfile,
} from '../../../data/facultyPortalData';
import type { TaMainTab } from './TaBottomNav';
import { AppSelect } from '../../ui/AppSelect';
import { PWAInstallButton } from '../../ui/PWAInstallButton';

interface TaMoreViewProps {
  member: FacultyMemberProfile;
  unreadMessagesCount: number;
  pendingOfficeHoursCount: number;
  onSwitchMember: (member: FacultyMemberProfile) => void;
  onNavigate: (tab: TaMainTab) => void;
  onSignOut: () => void;
}

export const TaMoreView = memo(function TaMoreView({
  member,
  unreadMessagesCount,
  pendingOfficeHoursCount,
  onSwitchMember,
  onNavigate,
  onSignOut,
}: TaMoreViewProps) {
  const { isDark, toggleTheme } = useTheme();

  const taOptions = useMemo(
    () =>
      FACULTY_TAS.map((ta) => ({
        value: ta.id,
        label: `${ta.name} (${ta.courseCode} — ${ta.id})`,
      })),
    []
  );

  return (
    <div className="space-y-4">
      {/* TA Profile & Course Switcher */}
      <section
        className="rounded-[20px] p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-14 h-14 rounded-[14px] overflow-hidden shrink-0 shadow-sm"
            style={{
              border: isDark
                ? '1.5px solid rgba(242, 201, 76, 0.45)'
                : '1.5px solid var(--border-tan)',
            }}
          >
            <img
              src={member.courseImage}
              alt={member.courseTitle}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)] truncate">
              {member.name}
            </h2>
            <p className="text-[11.5px] font-sans text-[var(--text-accent)] font-semibold">
              {member.courseCode} · {member.courseTitle}
            </p>
            <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
              {member.office} · {member.officeHours}
            </p>
          </div>
        </div>

        <AppSelect
          id="ta-switcher-select"
          ariaLabel="Switch Teaching Assistant profile"
          value={member.id}
          options={taOptions}
          onChange={(nextId) => {
            const found = FACULTY_TAS.find((ta) => ta.id === nextId);
            if (found) onSwitchMember(found);
          }}
        />
      </section>

      {/* Group 1: Communication */}
      <section className="space-y-2">
        <h3 className="px-1 text-[11px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-secondary)]">
          Communication
        </h3>
        <div
          className="rounded-[18px] overflow-hidden divide-y"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate('gradebook')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity"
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
                <ClipboardCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                  Gradebook &amp; Tasks
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                  Bulk grading, assignments &amp; quizzes
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('materials')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity"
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
                <FolderOpen className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                  Course Files
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                  All uploaded lab sheets &amp; PDFs
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity"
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
                <Mail className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                  Student Gmail
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                  {unreadMessagesCount} unread
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('office-hours')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity"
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
                <Clock className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                  Office Hours &amp; Q&amp;A
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                  {pendingOfficeHoursCount} pending requests
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>
        </div>
      </section>

      {/* Group 2: Campus */}
      <section className="space-y-2">
        <h3 className="px-1 text-[11px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-secondary)]">
          Campus
        </h3>
        <div
          className="rounded-[18px] overflow-hidden divide-y"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity"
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
                <MapPin className="w-4 h-4" />
              </span>
              <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                Campus Map
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cafeteria')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90 transition-opacity"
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
                <Coffee className="w-4 h-4" />
              </span>
              <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                Cafeteria Ordering
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>
        </div>
      </section>

      {/* Group 3: Settings & Account */}
      <section className="space-y-2">
        <h3 className="px-1 text-[11px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-secondary)]">
          Account
        </h3>
        <div
          className="rounded-[18px] overflow-hidden divide-y"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <PWAInstallButton variant="row" />

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  color: 'var(--text-accent)',
                }}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </span>
              <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                Theme
              </p>
            </div>
            <span className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)]">
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger-text)',
                }}
              >
                <LogOut className="w-4 h-4" />
              </span>
              <p className="text-[13px] font-sans font-bold text-[var(--status-danger-text)]">
                Sign Out
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          </button>
        </div>
      </section>
    </div>
  );
});
