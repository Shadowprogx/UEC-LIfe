import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Clock,
  GraduationCap,
  MapPin,
  X,
} from 'lucide-react';
import {
  COURSE_ATTENDANCE,
  DAYS_OF_WEEK,
  DayName,
  ScheduleSession,
  SessionAttendanceStatus,
} from '../data/campusData';
import {
  FACULTY_GROUPS,
  FacultyGroupCode,
} from '../data/facultyGroupsData';
import { useTheme } from '../context/ThemeContext';
import { isSessionLiveNow, useLiveClock } from '../hooks/useLiveClock';

interface ScheduleViewProps {
  groupCode?: FacultyGroupCode;
  onChangeGroup?: (group: FacultyGroupCode) => void;
  sessions: ScheduleSession[];
  onToggleAttendance: (sessionId: string, status?: SessionAttendanceStatus) => void;
  onBack?: () => void;
}

interface TimeSlotColumn {
  key: string;
  label: string;
  matchStart: string;
}

const TIME_SLOTS: TimeSlotColumn[] = [
  { key: '09-11', label: '09:00–11:00', matchStart: '09:00 AM' },
  { key: '11-01', label: '11:00–01:00', matchStart: '11:00 AM' },
  { key: '01-02', label: '01:00–02:00', matchStart: '01:00 PM' },
  { key: '02-04', label: '02:00–04:00', matchStart: '02:00 PM' },
];

export function ScheduleView({
  groupCode = 'C2',
  onChangeGroup,
  sessions,
  onToggleAttendance,
  onBack,
}: ScheduleViewProps) {
  const { isDark } = useTheme();
  const clock = useLiveClock();
  const [showAttendance, setShowAttendance] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const activeSession = activeSessionId
    ? sessions.find((s) => s.id === activeSessionId) ?? null
    : null;

  const totalAttended = COURSE_ATTENDANCE.reduce((acc, c) => acc + c.attendedCount, 0);
  const totalSessions = COURSE_ATTENDANCE.reduce((acc, c) => acc + c.totalCount, 0);
  const overallRate = totalSessions > 0 ? Math.round((totalAttended / totalSessions) * 100) : 0;

  const findSessionForCell = (day: DayName, matchStart: string): ScheduleSession | undefined =>
    sessions.find((s) => s.day === day && s.startTime === matchStart);

  const getStatusPalette = (status: SessionAttendanceStatus) => {
    if (!isDark) {
      switch (status) {
        case 'attended':
          return { bg: '#C6F0D5', text: '#0B3B21', muted: '#14532D' };
        case 'absent':
          return { bg: '#FAD1D1', text: '#5C1116', muted: '#7F1D1D' };
        default:
          return { bg: '#D6DAE0', text: '#1F2937', muted: '#4B5563' };
      }
    }
    switch (status) {
      case 'attended':
        return { bg: '#164E35', text: '#ECFDF5', muted: '#A7F3D0' };
      case 'absent':
        return { bg: '#632028', text: '#FEF2F2', muted: '#FECACA' };
      default:
        return { bg: '#2E3648', text: '#F1F5F9', muted: '#CBD5E1' };
    }
  };

  const tableBorderColor = isDark ? 'rgba(180, 194, 232, 0.22)' : '#C8CDD6';
  const headerCellBg = isDark ? '#181E42' : '#F3F4F6';
  const subHeaderCellBg = isDark ? '#232B57' : '#C7CBD1';
  const dayCellBg = isDark ? '#151B3B' : '#F4F5F7';
  const emptyCellBg = isDark ? '#101533' : '#FFFFFF';
  const orangeAccent = isDark ? '#F5B84F' : '#D97706';

  const renderTimetable = (expanded = false) => (
    <div
      className="w-full rounded-[12px] overflow-hidden"
      style={{
        backgroundColor: emptyCellBg,
        border: `1px solid ${tableBorderColor}`,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Official UEC Schedule Top Banner */}
      <div
        className="flex items-stretch"
        style={{
          backgroundColor: isDark ? '#13193A' : '#FFFFFF',
          borderBottom: `1px solid ${tableBorderColor}`,
        }}
      >
        <div
          className={`flex items-center gap-1.5 shrink-0 ${
            expanded ? 'px-3 py-2' : 'px-2 py-1.5'
          }`}
        >
          <img
            src="/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png"
            alt="UEC Logo"
            className={`${expanded ? 'w-8 h-8' : 'w-6 h-6'} object-contain shrink-0`}
          />
          <div className="leading-[1.1]">
            <p
              className={`${
                expanded ? 'text-[9.5px]' : 'text-[6.8px]'
              } font-sans font-extrabold`}
              style={{ color: isDark ? '#E2E8F0' : '#1E2952' }}
            >
              Faculty of CS &amp; IT
            </p>
            <p
              className={`${
                expanded ? 'text-[8.5px]' : 'text-[6.2px]'
              } font-sans font-bold`}
              style={{ color: isDark ? '#F5E2AC' : '#475569' }}
            >
              University of East Capital
            </p>
          </div>
        </div>

        <div
          className="flex-1 flex items-center justify-center px-2 py-1.5 text-center"
          style={{ backgroundColor: '#0F2557' }}
        >
          <span
            className={`${
              expanded ? 'text-[11.5px]' : 'text-[8.5px]'
            } font-sans font-extrabold tracking-[0.04em] text-white uppercase leading-tight`}
          >
            ACADEMIC SCHEDULE – GROUP {groupCode}
          </span>
        </div>
      </div>

      {/* Single Full-Fit Horizontal Grid Table */}
      <table className="w-full border-collapse table-fixed">
        <colgroup>
          <col style={{ width: '14%' }} />
          <col style={{ width: '21.5%' }} />
          <col style={{ width: '21.5%' }} />
          <col style={{ width: '21.5%' }} />
          <col style={{ width: '21.5%' }} />
        </colgroup>

        <thead>
          <tr>
            <th
              rowSpan={2}
              className={`text-center align-middle font-sans font-extrabold ${
                expanded ? 'text-[11px] py-2 px-1.5' : 'text-[8px] py-1 px-0.5'
              }`}
              style={{
                backgroundColor: headerCellBg,
                color: orangeAccent,
                borderRight: `1px solid ${tableBorderColor}`,
                borderBottom: `1px solid ${tableBorderColor}`,
              }}
            >
              Day
            </th>
            <th
              colSpan={4}
              className={`text-center font-sans font-extrabold ${
                expanded ? 'text-[11px] py-1.5' : 'text-[8px] py-1'
              }`}
              style={{
                backgroundColor: headerCellBg,
                color: orangeAccent,
                borderBottom: `1px solid ${tableBorderColor}`,
              }}
            >
              Time
            </th>
          </tr>
          <tr>
            {TIME_SLOTS.map((slot, idx) => (
              <th
                key={slot.key}
                className={`text-center font-sans font-extrabold tabular-nums whitespace-nowrap ${
                  expanded ? 'text-[10.5px] py-1.5 px-1' : 'text-[7.2px] py-1 px-0.5'
                }`}
                style={{
                  backgroundColor: subHeaderCellBg,
                  color: orangeAccent,
                  borderRight:
                    idx < TIME_SLOTS.length - 1
                      ? `1px solid ${tableBorderColor}`
                      : undefined,
                  borderBottom: `1px solid ${tableBorderColor}`,
                }}
              >
                {slot.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {DAYS_OF_WEEK.map((day, rowIdx) => {
            const isLastRow = rowIdx === DAYS_OF_WEEK.length - 1;
            const isThursday = day === 'Thursday';
            const isToday = day === clock.dayName;

            return (
              <tr key={day}>
                <td
                  className={`text-center align-middle font-sans font-extrabold ${
                    expanded
                      ? 'text-[11px] px-1.5 py-3'
                      : isThursday
                        ? 'text-[7.5px] px-0.5 py-2'
                        : 'text-[7.5px] px-0.5 py-2'
                  }`}
                  style={{
                    backgroundColor: isToday
                      ? isDark
                        ? '#223061'
                        : '#E7EDF9'
                      : dayCellBg,
                    color: isToday
                      ? isDark
                        ? '#6EE7B7'
                        : '#0F2557'
                      : orangeAccent,
                    borderRight: `1px solid ${tableBorderColor}`,
                    borderBottom: isLastRow
                      ? undefined
                      : `1px solid ${tableBorderColor}`,
                  }}
                >
                  <div>{day}</div>
                  {isToday && (
                    <div
                      className="mt-0.5 text-[6px] font-extrabold uppercase tracking-wider"
                      style={{ color: isDark ? '#34D399' : '#16A34A' }}
                    >
                      Today
                    </div>
                  )}
                </td>

                {TIME_SLOTS.map((slot, colIdx) => {
                  const session = findSessionForCell(day, slot.matchStart);
                  const isLastCol = colIdx === TIME_SLOTS.length - 1;

                  if (!session) {
                    return (
                      <td
                        key={`${day}-${slot.key}`}
                        className={expanded ? 'h-[78px]' : isThursday ? 'h-[26px]' : 'h-[76px]'}
                        style={{
                          backgroundColor: emptyCellBg,
                          borderRight: isLastCol
                            ? undefined
                            : `1px solid ${tableBorderColor}`,
                          borderBottom: isLastRow
                            ? undefined
                            : `1px solid ${tableBorderColor}`,
                        }}
                      />
                    );
                  }

                  const palette = getStatusPalette(session.attendanceStatus);
                  const isLiveCell = isSessionLiveNow(session, clock.now);

                  return (
                    <td
                      key={`${day}-${slot.key}`}
                      className="p-0 align-middle"
                      style={{
                        backgroundColor: palette.bg,
                        borderRight: isLastCol
                          ? undefined
                          : `1px solid ${tableBorderColor}`,
                        borderBottom: isLastRow
                          ? undefined
                          : `1px solid ${tableBorderColor}`,
                        boxShadow: isLiveCell
                          ? 'inset 0 0 0 2px #22C55E'
                          : undefined,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSessionId(session.id)}
                        className={`relative w-full h-full flex flex-col items-center justify-center text-center transition-opacity hover:opacity-90 active:opacity-80 cursor-pointer break-words ${
                          expanded ? 'px-2 py-2.5 min-h-[94px]' : 'px-1 py-1.5 min-h-[76px]'
                        }`}
                        style={{ color: palette.text }}
                      >
                        {isLiveCell && (
                          <span
                            className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#22C55E] animate-pulse"
                            aria-label="In progress now"
                          />
                        )}

                        {session.type === 'Activity' ? (
                          <span
                            className={`${
                              expanded ? 'text-[10.5px]' : 'text-[7.2px]'
                            } font-sans font-extrabold leading-[1.18]`}
                          >
                            {session.title}
                          </span>
                        ) : (
                          <div
                            className={`w-full space-y-[1.5px] ${
                              expanded
                                ? 'text-[10px] leading-[1.28]'
                                : 'text-[6.4px] leading-[1.15]'
                            } font-sans`}
                          >
                            <p className="font-bold opacity-90">[{session.type}]</p>
                            <p
                              className={`${
                                expanded ? 'text-[10.2px]' : 'text-[6.8px]'
                              } font-extrabold`}
                            >
                              {session.title} ({session.code})
                            </p>
                            <p className="font-bold" style={{ color: palette.muted }}>
                              Group {groupCode}
                            </p>
                            <p className="font-semibold" style={{ color: palette.muted }}>
                              {session.location}
                            </p>
                            <p className="font-bold" style={{ color: palette.text }}>
                              {session.instructor}
                            </p>
                          </div>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Header */}
      <div className="px-5 pt-6 pb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {(onBack || showAttendance) && (
            <button
              type="button"
              onClick={() => (showAttendance ? setShowAttendance(false) : onBack?.())}
              aria-label={showAttendance ? 'Back to Schedule' : 'Back to Home'}
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] leading-tight text-[var(--text-primary)] truncate">
              {showAttendance ? 'Attendance' : 'Academic Schedule'}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAttendance((prev) => !prev)}
          className="min-h-[40px] px-2 flex items-center text-[12.5px] font-sans font-semibold text-[var(--text-accent)] underline underline-offset-4 hover:opacity-80 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
        >
          {showAttendance ? 'Timetable' : 'Attendance'}
        </button>
      </div>

      {/* Horizontal 12-Group Schedule Switcher */}
      {!showAttendance && onChangeGroup && (
        <div className="px-3 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FACULTY_GROUPS.map((grp) => {
            const active = grp === groupCode;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  setActiveSessionId(null);
                  onChangeGroup(grp);
                }}
                className="min-h-[34px] px-3 py-1 rounded-full text-[11.5px] font-sans font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                        boxShadow: 'var(--shadow-card)',
                      }
                    : {
                        backgroundColor: 'var(--pill-inactive-bg)',
                        border: '1px solid var(--pill-inactive-border)',
                        color: 'var(--pill-inactive-text)',
                      }
                }
              >
                {grp}
              </button>
            );
          })}
        </div>
      )}

      <AnimatePresence mode="wait">
        {!showAttendance ? (
          <motion.div
            key={`schedule-tab-${groupCode}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="px-2.5 space-y-3"
          >
            {/* Single Horizontal Full-Fit Timetable */}
            <div className="w-full">{renderTimetable(false)}</div>

            {/* Compact Attendance Status Legend */}
            <div
              className="rounded-[14px] px-4 py-2.5 flex items-center justify-around gap-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {(
                [
                  { status: 'attended', label: 'Attended' },
                  { status: 'absent', label: 'Absent' },
                  { status: 'upcoming', label: 'Upcoming' },
                ] as const
              ).map((item) => {
                const swatch = getStatusPalette(item.status);
                return (
                  <div
                    key={item.status}
                    className="inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold text-[var(--text-primary)]"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-[4px] shrink-0"
                      style={{
                        backgroundColor: swatch.bg,
                        border: `1px solid ${tableBorderColor}`,
                      }}
                    />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="attendance-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="px-4 space-y-4"
          >
            {/* Overall Attendance Summary Card */}
            <div
              className="rounded-[20px] p-4 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <p className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)]">
                  Overall Attendance Rate
                </p>
                <p className="mt-1 text-[28px] font-sans font-extrabold text-[var(--text-primary)] leading-none tabular-nums">
                  {overallRate}%
                </p>
                <p className="mt-1 text-[11px] font-sans text-[var(--text-accent-muted)] tabular-nums">
                  {totalAttended} of {totalSessions} sessions attended
                </p>
              </div>
              <div
                className="px-3 py-1.5 rounded-full text-[11px] font-sans font-bold"
                style={{
                  backgroundColor: 'var(--status-bg)',
                  border: '1px solid var(--status-border)',
                  color: 'var(--status-text)',
                }}
              >
                Good Standing
              </div>
            </div>

            {/* Course Attendance Cards */}
            <div className="space-y-3">
              {COURSE_ATTENDANCE.map((course) => {
                const pct = Math.round((course.attendedCount / course.totalCount) * 100);
                return (
                  <div
                    key={course.code}
                    className="rounded-[18px] p-4 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {course.title}
                        </h3>
                        <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
                          {course.code} • {course.instructor}
                        </p>
                      </div>
                      <span className="text-[14px] font-sans font-extrabold text-[var(--text-accent)] tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div
                      className="h-2 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-subcard)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: 'var(--btn-primary-bg)',
                        }}
                      />
                    </div>

                    <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                      Attended {course.attendedCount} / {course.totalCount} sessions
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Session Details & Attendance Toggle Bottom Sheet */}
      <AnimatePresence>
        {activeSession && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setActiveSessionId(null)}
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-[26px] p-5 pb-8 space-y-4"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderTop: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
                    [{activeSession.type}] • {activeSession.code} • {activeSession.day}
                  </p>
                  <h3 className="mt-0.5 text-[16px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                    {activeSession.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSessionId(null)}
                  aria-label="Close session details"
                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="rounded-[16px] p-3.5 space-y-2.5 text-[12.5px] font-sans"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {activeSession.day} • {activeSession.startTime} – {activeSession.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="text-[var(--text-primary)]">{activeSession.instructor}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#D9554C] shrink-0" />
                  <span className="text-[var(--text-secondary)]">
                    {activeSession.location} · Group {groupCode}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { status: 'attended', label: 'Attended' },
                      { status: 'absent', label: 'Absent' },
                      { status: 'upcoming', label: 'Upcoming' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = activeSession.attendanceStatus === opt.status;
                    const optPalette = getStatusPalette(opt.status);
                    return (
                      <button
                        key={opt.status}
                        type="button"
                        onClick={() => onToggleAttendance(activeSession.id, opt.status)}
                        className="h-[42px] rounded-[12px] font-sans font-semibold text-[12px] flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] cursor-pointer"
                        style={
                          isSelected
                            ? {
                                backgroundColor: optPalette.bg,
                                color: optPalette.text,
                                border: `1.5px solid ${optPalette.muted}`,
                              }
                            : {
                                backgroundColor: 'var(--pill-inactive-bg)',
                                border: '1px solid var(--pill-inactive-border)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSessionId(null)}
                  className="w-full h-[42px] rounded-[12px] font-sans font-semibold text-[13px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
