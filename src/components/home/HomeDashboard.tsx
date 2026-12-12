import { memo } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Clock,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import type { ScheduleSession } from '../../data/campusData';
import type { AppView } from './types';

interface HomeDashboardProps {
  isDark: boolean;
  nextLecture: ScheduleSession;
  nextLectureBadge?: string;
  isLectureLive: boolean;
  gpaValue: number;
  onNavigate: (view: AppView) => void;
  onOpenLecturePdf: (courseCode: string) => void;
}

export const HomeDashboard = memo(function HomeDashboard({
  isDark,
  nextLecture,
  nextLectureBadge,
  isLectureLive,
  gpaValue,
  onNavigate,
  onOpenLecturePdf,
}: HomeDashboardProps) {
  const campusLifeCardBg = isDark ? '#2B1F56' : '#CFC5DF';

  return (
    <main className="flex-1 min-h-0 px-4 pt-2.5 pb-[84px] flex flex-col justify-between gap-2">
      {/* 1. NEXT LECTURE Card */}
      <section
        aria-label="Next lecture"
        className="rounded-[16px] px-3.5 py-2.5 shrink-0"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, rgba(33, 41, 98, 0.92) 0%, rgba(22, 27, 72, 0.96) 100%)'
            : 'var(--bg-card)',
          border: isDark
            ? '1px solid rgba(245, 226, 172, 0.24)'
            : '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[var(--text-accent)] min-w-0">
            {isLectureLive ? (
              <span
                className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Calendar className="w-[14px] h-[14px] shrink-0" strokeWidth={2.1} />
            )}
            <span className="text-[10.5px] font-sans font-extrabold tracking-[0.04em] uppercase truncate">
              {isLectureLive ? 'IN PROGRESS NOW' : 'NEXT LECTURE'}
            </span>
            {nextLectureBadge && (
              <span
                className="px-1.5 py-[1px] rounded-full text-[9px] font-sans font-bold shrink-0"
                style={
                  isLectureLive
                    ? {
                        backgroundColor: isDark
                          ? 'rgba(16, 185, 129, 0.24)'
                          : '#DCFCE7',
                        color: isDark ? '#6EE7B7' : '#15803D',
                      }
                    : {
                        backgroundColor: 'var(--bg-subcard)',
                        color: 'var(--text-accent)',
                      }
                }
              >
                {nextLectureBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="flex items-center gap-0.5 text-[10.5px] font-sans font-semibold text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <span>View All</span>
            <ChevronRight className="w-[13px] h-[13px]" strokeWidth={2.2} />
          </button>
        </div>

        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-sans font-extrabold text-[var(--text-primary)] leading-tight truncate">
              {nextLecture.title}
            </h2>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-sans font-medium text-[var(--text-secondary)]">
              <Clock className="w-[12px] h-[12px] shrink-0" strokeWidth={1.95} />
              <span className="tabular-nums">
                {nextLecture.startTime} – {nextLecture.endTime}
              </span>
              <span aria-hidden="true" className="mx-0.5">
                •
              </span>
              <MapPin className="w-[12px] h-[12px] shrink-0" strokeWidth={1.95} />
              <span className="truncate">{nextLecture.location}</span>
            </div>
          </div>

          {/* Raised Square PDF Button */}
          <button
            type="button"
            onClick={() => onOpenLecturePdf(nextLecture.code)}
            className="w-[54px] h-[54px] rounded-[13px] flex flex-col items-center justify-center gap-0.5 shrink-0 active:scale-95 transition-transform cursor-pointer focus:outline-none"
            style={{
              background: isDark
                ? 'linear-gradient(145deg, #3D306D 0%, #272052 100%)'
                : '#FAF4E8',
              border: isDark
                ? '1px solid rgba(245, 226, 172, 0.42)'
                : '1px solid rgba(255, 255, 255, 0.8)',
              color: isDark ? '#F5E2AC' : '#1D1E44',
              boxShadow: isDark
                ? '0 6px 14px rgba(10, 12, 36, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.10)'
                : 'var(--shadow-card)',
            }}
          >
            <svg
              viewBox="0 0 28 30"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[21px] h-[22px]"
              aria-hidden="true"
            >
              <path
                d="M6 2.5h11l5.5 5.5v18.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-22a2 2 0 0 1 2-2Z"
                stroke="currentColor"
                strokeWidth="1.95"
                strokeLinejoin="round"
              />
              <path
                d="M17 2.5v5.5h5.5"
                stroke="currentColor"
                strokeWidth="1.95"
                strokeLinejoin="round"
              />
              <text
                x="13.2"
                y="20.5"
                textAnchor="middle"
                fill="currentColor"
                fontSize="6.8"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                PDF
              </text>
            </svg>
            <span className="text-[10.5px] font-sans font-extrabold leading-none">PDF</span>
          </button>
        </div>
      </section>

      {/* 2. 2x2 Quick Action Grid */}
      <section aria-label="Quick actions" className="grid grid-cols-2 gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('lectures')}
          className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer focus:outline-none"
          style={{
            background: isDark
              ? 'linear-gradient(155deg, rgba(39, 48, 114, 0.90) 0%, rgba(24, 30, 78, 0.95) 100%)'
              : '#F3EBD8',
            border: isDark
              ? '1.5px solid rgba(196, 181, 253, 0.34)'
              : '1.5px solid #7D6D86',
            color: isDark ? '#F7F8FF' : '#2E2448',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <BookOpen
            className="w-[21px] h-[21px]"
            style={{ color: isDark ? '#DDD6FE' : 'currentColor' }}
            strokeWidth={1.85}
          />
          <span className="text-[12px] font-sans font-bold leading-none">Courses</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer focus:outline-none"
          style={{
            background: isDark
              ? 'linear-gradient(155deg, rgba(39, 48, 114, 0.90) 0%, rgba(24, 30, 78, 0.95) 100%)'
              : '#F3EBD8',
            border: isDark
              ? '1.5px solid rgba(196, 181, 253, 0.34)'
              : '1.5px solid #7D6D86',
            color: isDark ? '#F7F8FF' : '#2E2448',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <CalendarCheck
            className="w-[21px] h-[21px]"
            style={{ color: isDark ? '#DDD6FE' : 'currentColor' }}
            strokeWidth={1.85}
          />
          <span className="text-[12px] font-sans font-bold leading-none">Assignments</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('padel')}
          className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer focus:outline-none"
          style={{
            background: isDark
              ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.90) 0%, rgba(44, 28, 74, 0.95) 100%)'
              : '#E4D1B0',
            border: isDark ? '1.5px solid rgba(245, 226, 172, 0.32)' : 'none',
            color: isDark ? '#F7F8FF' : '#2E2448',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <svg
            viewBox="0 0 36 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[29px] h-[26px]"
            style={{ color: isDark ? '#F5E2AC' : 'currentColor' }}
            aria-hidden="true"
          >
            <circle cx="18" cy="4.2" r="2.7" stroke="currentColor" strokeWidth="1.65" />
            <path d="M16.2 2.9c1 .9 2.6.9 3.6 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <g transform="rotate(-38 14 16)">
              <ellipse cx="14" cy="11.5" rx="6" ry="7.2" stroke="currentColor" strokeWidth="1.7" />
              <line x1="14" y1="18.7" x2="14" y2="27" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="12" cy="9.5" r="0.7" fill="currentColor" />
              <circle cx="14" cy="9.5" r="0.7" fill="currentColor" />
              <circle cx="16" cy="9.5" r="0.7" fill="currentColor" />
              <circle cx="11" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="13" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="15" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="17" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="12" cy="13.9" r="0.7" fill="currentColor" />
              <circle cx="14" cy="13.9" r="0.7" fill="currentColor" />
              <circle cx="16" cy="13.9" r="0.7" fill="currentColor" />
            </g>
            <g transform="rotate(38 22 16)">
              <ellipse cx="22" cy="11.5" rx="6" ry="7.2" stroke="currentColor" strokeWidth="1.7" />
              <line x1="22" y1="18.7" x2="22" y2="27" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="20" cy="9.5" r="0.7" fill="currentColor" />
              <circle cx="22" cy="9.5" r="0.7" fill="currentColor" />
              <circle cx="24" cy="9.5" r="0.7" fill="currentColor" />
              <circle cx="19" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="21" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="23" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="25" cy="11.7" r="0.7" fill="currentColor" />
              <circle cx="20" cy="13.9" r="0.7" fill="currentColor" />
              <circle cx="22" cy="13.9" r="0.7" fill="currentColor" />
              <circle cx="24" cy="13.9" r="0.7" fill="currentColor" />
            </g>
          </svg>
          <span className="text-[12px] font-sans font-bold leading-none">Padel Booking</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cafeteria')}
          className="h-[clamp(66px,9.2dvh,84px)] rounded-[15px] flex flex-col items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer focus:outline-none"
          style={{
            background: isDark
              ? 'linear-gradient(155deg, rgba(68, 44, 102, 0.90) 0%, rgba(44, 28, 74, 0.95) 100%)'
              : '#E4D1B0',
            border: isDark ? '1.5px solid rgba(245, 226, 172, 0.32)' : 'none',
            color: isDark ? '#F7F8FF' : '#2E2448',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <svg
            viewBox="0 0 36 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[26px] h-[23px]"
            style={{ color: isDark ? '#F5E2AC' : 'currentColor' }}
            aria-hidden="true"
          >
            <path d="M10.5 7.5c0-1.4 1.3-1.8 1.3-3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M14.5 7.5c0-1.4 1.3-1.8 1.3-3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M7.5 11.5h11v6.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-6.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M18.5 13h1.8a2.2 2.2 0 0 1 0 4.4h-1.8" stroke="currentColor" strokeWidth="1.8" />
            <path d="M5.5 25.5h15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M27.5 6v6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M25 6v4.5a2.5 2.5 0 0 0 5 0V6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M27.5 13v13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
          <span className="text-[12px] font-sans font-bold leading-none">Cafeteria</span>
        </button>
      </section>

      {/* 3. GPA & Grades Section */}
      <section aria-label="GPA and Grades" className="shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="font-serif font-extrabold text-[15.5px] text-[var(--text-primary)] leading-tight">
            GPA &amp; Grades
          </h2>

          <button
            type="button"
            onClick={() => onNavigate('gpa')}
            className="flex items-center gap-0.5 text-[10.5px] font-sans font-semibold text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <span>View All</span>
            <ChevronRight className="w-[13px] h-[13px]" strokeWidth={2.2} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('gpa')}
          className="w-full text-left rounded-[15px] px-3 py-2 flex items-center justify-between active:scale-[0.99] transition-transform cursor-pointer focus:outline-none"
          style={{
            background: isDark
              ? 'linear-gradient(135deg, rgba(58, 38, 102, 0.90) 0%, rgba(36, 24, 74, 0.95) 100%)'
              : 'var(--bg-card-accent)',
            border: isDark
              ? '1px solid rgba(212, 188, 255, 0.26)'
              : '1px solid var(--border-accent-card)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-[4.5px] h-[38px] rounded-full shrink-0"
              style={{
                backgroundColor: isDark ? '#F5E2AC' : 'var(--btn-primary-bg)',
                boxShadow: isDark ? '0 0 10px rgba(245, 226, 172, 0.35)' : undefined,
              }}
              aria-hidden="true"
            />
            <div
              className="w-[36px] h-[36px] rounded-[11px] flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isDark ? 'rgba(11, 16, 46, 0.55)' : 'var(--bg-card)',
                border: isDark
                  ? '1px solid rgba(245, 226, 172, 0.32)'
                  : '1px solid var(--border-accent-card)',
                color: isDark ? '#F5E2AC' : 'var(--text-accent)',
              }}
            >
              <Award className="w-[18px] h-[18px]" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-sans font-extrabold text-[var(--text-primary)] leading-snug truncate tabular-nums">
                GPA: {gpaValue.toFixed(2)}{' '}
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  / 4.00
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-sans font-medium text-[var(--text-secondary)] truncate">
                <GraduationCap className="w-[12px] h-[12px] shrink-0" strokeWidth={1.95} />
                <span className="truncate">Semester 1</span>
              </div>
            </div>
          </div>

          <ChevronRight
            className="w-[17px] h-[17px] text-[var(--text-primary)] shrink-0"
            strokeWidth={2.2}
          />
        </button>
      </section>

      {/* 4. CAMPUS LIFE Banner Card */}
      <section aria-label="Campus life" className="shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('campus-life')}
          className="relative w-full text-left overflow-hidden rounded-[15px] h-[clamp(66px,8.8dvh,82px)] flex items-center active:scale-[0.99] transition-transform cursor-pointer focus:outline-none"
          style={{
            backgroundColor: campusLifeCardBg,
            border: isDark
              ? '1px solid rgba(212, 188, 255, 0.28)'
              : '1px solid var(--border-accent-card)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="absolute left-0 top-0 bottom-0 w-[62%] overflow-hidden">
            <img
              src="/assets/images/campus_concert.jpg"
              alt="Campus concert event"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[50%_38%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 w-20"
              style={{
                background: `linear-gradient(to right, transparent, ${campusLifeCardBg})`,
              }}
            />
          </div>

          <svg
            viewBox="0 0 400 92"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 168 0 C 198 26, 214 56, 218 92 L 400 92 L 400 0 Z"
              fill={campusLifeCardBg}
            />
          </svg>

          <div className="relative z-10 ml-[48%] flex-1 pr-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div
                className="text-[14px] font-sans font-extrabold tracking-[0.02em] leading-tight"
                style={{ color: isDark ? '#F5E2AC' : 'var(--text-primary)' }}
              >
                CAMPUS LIFE
              </div>
            </div>
            <ChevronRight
              className="w-[17px] h-[17px] shrink-0"
              style={{ color: isDark ? '#F5E2AC' : 'var(--text-primary)' }}
              strokeWidth={2.2}
            />
          </div>
        </button>
      </section>
    </main>
  );
});
