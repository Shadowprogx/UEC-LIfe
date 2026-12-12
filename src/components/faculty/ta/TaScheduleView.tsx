import { memo, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Clock,
  GraduationCap,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  DayName,
  ScheduleSession,
} from '../../../data/campusData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
} from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import { useTheme } from '../../../context/ThemeContext';
import { isSessionLiveNow, useLiveClock } from '../../../hooks/useLiveClock';

interface TaScheduleViewProps {
  member: FacultyMemberProfile;
  schedulesByGroup: Record<FacultyGroupCode, ScheduleSession[]>;
  onOpenSectionForGroup: (group: FacultyGroupCode, sessionNumber?: number) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

interface TimeSlotColumn {
  key: string;
  label: string;
  matchStart: string;
  endTime: string;
}

const TIME_SLOTS: TimeSlotColumn[] = [
  { key: '09-11', label: '09:00–11:00', matchStart: '09:00 AM', endTime: '11:00 AM' },
  { key: '11-01', label: '11:00–01:00', matchStart: '11:00 AM', endTime: '01:00 PM' },
  { key: '01-02', label: '01:00–02:00', matchStart: '01:00 PM', endTime: '02:00 PM' },
  { key: '02-04', label: '02:00–04:00', matchStart: '02:00 PM', endTime: '04:00 PM' },
];

interface TaScheduledClass {
  id: string;
  group: FacultyGroupCode;
  groupIndex: number;
  session: ScheduleSession;
}

const FALLBACK_SLOTS: Array<{ day: DayName; slotIdx: number }> = [
  { day: 'Sunday', slotIdx: 1 },
  { day: 'Tuesday', slotIdx: 2 },
  { day: 'Wednesday', slotIdx: 3 },
  { day: 'Monday', slotIdx: 3 },
  { day: 'Thursday', slotIdx: 1 },
];

export const TaScheduleView = memo(function TaScheduleView({
  member,
  schedulesByGroup,
  onOpenSectionForGroup,
  registerBackHandler,
}: TaScheduleViewProps) {
  const { isDark } = useTheme();
  const clock = useLiveClock();
  const [activeClassId, setActiveClassId] = useState<string | null>(null);

  const availableGroups: FacultyGroupCode[] = useMemo(
    () => (member.assignedGroups?.length ? member.assignedGroups : FACULTY_GROUPS.slice(0, 3)),
    [member.assignedGroups]
  );

  // Build ONLY the TA's own section/lab/tutorial classes across their assigned groups (zero lectures, zero doctor names)
  const taClasses: TaScheduledClass[] = useMemo(() => {
    const items: TaScheduledClass[] = [];
    const occupiedKeys = new Set<string>();

    availableGroups.forEach((grp, grpIdx) => {
      const groupSessions = schedulesByGroup[grp] ?? [];
      const matching = groupSessions.filter(
        (s) =>
          s.code === member.courseCode &&
          s.type !== 'Lecture' &&
          s.type !== 'Activity'
      );

      if (matching.length > 0) {
        matching.forEach((s) => {
          occupiedKeys.add(`${s.day}-${s.startTime}`);
          items.push({
            id: `${grp}-${s.id}`,
            group: grp,
            groupIndex: grpIdx,
            session: {
              ...s,
              instructor: member.name,
            },
          });
        });
      } else {
        // Synthesize a clean weekly section/workshop slot if this course only has lectures in raw group schedules
        const fallback =
          FALLBACK_SLOTS.find(
            (slot) => !occupiedKeys.has(`${slot.day}-${TIME_SLOTS[slot.slotIdx].matchStart}`)
          ) ?? FALLBACK_SLOTS[grpIdx % FALLBACK_SLOTS.length];
        const slotMeta = TIME_SLOTS[fallback.slotIdx];
        occupiedKeys.add(`${fallback.day}-${slotMeta.matchStart}`);

        items.push({
          id: `${grp}-ta-synth-${member.courseCode}`,
          group: grp,
          groupIndex: grpIdx,
          session: {
            id: `ta-${grp}-${member.courseCode}`,
            day: fallback.day,
            startTime: slotMeta.matchStart,
            endTime: slotMeta.endTime,
            type: 'Tutorial',
            code: member.courseCode,
            title: member.courseTitle,
            instructor: member.name,
            location: member.office,
            attended: false,
            attendanceStatus: 'upcoming',
          },
        });
      }
    });

    return items;
  }, [availableGroups, schedulesByGroup, member.courseCode, member.courseTitle, member.name, member.office]);

  const activeClass = useMemo(
    () => (activeClassId ? taClasses.find((c) => c.id === activeClassId) ?? null : null),
    [activeClassId, taClasses]
  );

  // Close session detail bottom sheet first on Back tap
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (activeClassId !== null) {
        setActiveClassId(null);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, activeClassId]);

  const getGroupPalette = (groupIndex: number) => {
    if (!isDark) {
      switch (groupIndex % 3) {
        case 0:
          return { bg: '#C6F0D5', text: '#0B3B21', muted: '#14532D' };
        case 1:
          return { bg: '#D9E8FF', text: '#0F2557', muted: '#1E3A8A' };
        default:
          return { bg: '#FDE7C2', text: '#5C3404', muted: '#7C4A03' };
      }
    }
    switch (groupIndex % 3) {
      case 0:
        return { bg: '#164E35', text: '#ECFDF5', muted: '#A7F3D0' };
      case 1:
        return { bg: '#1D3566', text: '#EFF6FF', muted: '#BFDBFE' };
      default:
        return { bg: '#5C3B14', text: '#FEF3C7', muted: '#FDE68A' };
    }
  };

  const tableBorderColor = isDark ? 'rgba(180, 194, 232, 0.22)' : '#C8CDD6';
  const headerCellBg = isDark ? '#181E42' : '#F3F4F6';
  const subHeaderCellBg = isDark ? '#232B57' : '#C7CBD1';
  const dayCellBg = isDark ? '#151B3B' : '#F4F5F7';
  const emptyCellBg = isDark ? '#101533' : '#FFFFFF';
  const orangeAccent = isDark ? '#F5B84F' : '#D97706';

  const findClassesForCell = (day: DayName, matchStart: string): TaScheduledClass[] =>
    taClasses.filter((item) => item.session.day === day && item.session.startTime === matchStart);

  return (
    <div className="space-y-3 pb-6">
      {/* Official UEC Horizontal Full-Fit Timetable Grid (Matches Student Schedule Design) */}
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
          <div className="flex items-center gap-1.5 shrink-0 px-2 py-1.5">
            <img
              src="/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png"
              alt="UEC Logo"
              className="w-6 h-6 object-contain shrink-0"
            />
            <div className="leading-[1.1]">
              <p
                className="text-[6.8px] font-sans font-extrabold"
                style={{ color: isDark ? '#E2E8F0' : '#1E2952' }}
              >
                Faculty of CS &amp; IT
              </p>
              <p
                className="text-[6.2px] font-sans font-bold"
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
            <span className="text-[8.2px] font-sans font-extrabold tracking-[0.04em] text-white uppercase leading-tight">
              TA SCHEDULE – {member.courseCode} ({availableGroups.join(' · ')})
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
                className="text-center align-middle font-sans font-extrabold text-[8px] py-1 px-0.5"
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
                className="text-center font-sans font-extrabold text-[8px] py-1"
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
                  className="text-center font-sans font-extrabold tabular-nums whitespace-nowrap text-[7.2px] py-1 px-0.5"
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
              const isToday = day === clock.dayName;

              return (
                <tr key={day}>
                  <td
                    className="text-center align-middle font-sans font-extrabold text-[7.5px] px-0.5 py-2"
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
                    const cellItems = findClassesForCell(day, slot.matchStart);
                    const isLastCol = colIdx === TIME_SLOTS.length - 1;

                    if (cellItems.length === 0) {
                      return (
                        <td
                          key={`${day}-${slot.key}`}
                          className="h-[74px]"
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

                    if (cellItems.length === 1) {
                      const item = cellItems[0];
                      const palette = getGroupPalette(item.groupIndex);
                      const isLiveCell = isSessionLiveNow(item.session, clock.now);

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
                            onClick={() => setActiveClassId(item.id)}
                            className="relative w-full h-full flex flex-col items-center justify-center text-center transition-opacity hover:opacity-90 active:opacity-80 cursor-pointer break-words px-1 py-1.5 min-h-[74px]"
                            style={{ color: palette.text }}
                          >
                            {isLiveCell && (
                              <span
                                className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#22C55E] animate-pulse"
                                aria-label="In progress now"
                              />
                            )}
                            <div className="w-full space-y-[1.5px] text-[6.4px] leading-[1.16] font-sans">
                              <p className="font-bold opacity-90">[{item.session.type}]</p>
                              <p className="text-[6.8px] font-extrabold">
                                {item.session.title} ({item.session.code})
                              </p>
                              <p className="font-extrabold" style={{ color: palette.muted }}>
                                Group {item.group}
                              </p>
                              <p className="font-semibold" style={{ color: palette.muted }}>
                                {item.session.location}
                              </p>
                            </div>
                          </button>
                        </td>
                      );
                    }

                    // Multiple assigned groups in the same time slot: stack compactly inside cell
                    return (
                      <td
                        key={`${day}-${slot.key}`}
                        className="p-0 align-top"
                        style={{
                          backgroundColor: emptyCellBg,
                          borderRight: isLastCol
                            ? undefined
                            : `1px solid ${tableBorderColor}`,
                          borderBottom: isLastRow
                            ? undefined
                            : `1px solid ${tableBorderColor}`,
                        }}
                      >
                        <div className="flex flex-col h-full min-h-[74px]">
                          {cellItems.map((item, idx) => {
                            const palette = getGroupPalette(item.groupIndex);
                            const isLiveCell = isSessionLiveNow(item.session, clock.now);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setActiveClassId(item.id)}
                                className="relative flex-1 w-full flex flex-col items-center justify-center text-center transition-opacity hover:opacity-90 active:opacity-80 cursor-pointer break-words px-1 py-1"
                                style={{
                                  backgroundColor: palette.bg,
                                  color: palette.text,
                                  borderTop:
                                    idx > 0 ? `1px solid ${tableBorderColor}` : undefined,
                                  boxShadow: isLiveCell
                                    ? 'inset 0 0 0 1.5px #22C55E'
                                    : undefined,
                                }}
                              >
                                {isLiveCell && (
                                  <span
                                    className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse"
                                    aria-label="In progress now"
                                  />
                                )}
                                <div className="w-full space-y-[1px] text-[6px] leading-[1.12] font-sans">
                                  <p className="font-extrabold">
                                    [{item.session.type}] · {item.group}
                                  </p>
                                  <p className="font-semibold truncate" style={{ color: palette.muted }}>
                                    {item.session.location}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Compact Group Legend (Matches Student Schedule Legend Bar) */}
      <div
        className="rounded-[14px] px-4 py-2.5 flex items-center justify-around gap-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {availableGroups.map((grp, idx) => {
          const swatch = getGroupPalette(idx);
          const count = taClasses.filter((c) => c.group === grp).length;
          return (
            <div
              key={grp}
              className="inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold text-[var(--text-primary)] tabular-nums"
            >
              <span
                className="w-3.5 h-3.5 rounded-[4px] shrink-0"
                style={{
                  backgroundColor: swatch.bg,
                  border: `1px solid ${tableBorderColor}`,
                }}
              />
              <span>
                Group {grp} ({count})
              </span>
            </div>
          );
        })}
      </div>

      {/* Session Details Bottom Sheet */}
      <AnimatePresence>
        {activeClass && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setActiveClassId(null)}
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
                    [{activeClass.session.type}] · {activeClass.session.code} · {activeClass.session.day}
                  </p>
                  <h3 className="mt-0.5 text-[16px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                    {activeClass.session.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveClassId(null)}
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
                    {activeClass.session.day} · {activeClass.session.startTime} – {activeClass.session.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="text-[var(--text-primary)]">{member.name}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#D9554C] shrink-0" />
                  <span className="text-[var(--text-secondary)]">
                    {activeClass.session.location} · Group {activeClass.group}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="text-[var(--text-secondary)] tabular-nums">
                    {(FACULTY_STUDENTS_BY_GROUP[activeClass.group] ?? []).length} Students in Group {activeClass.group}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const grp = activeClass.group;
                    setActiveClassId(null);
                    onOpenSectionForGroup(grp);
                  }}
                  className="w-full h-[44px] rounded-[12px] font-sans font-bold text-[13px] inline-flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <CalendarDays className="w-4 h-4" />
                  Open Group {activeClass.group} Sections
                </button>

                <button
                  type="button"
                  onClick={() => setActiveClassId(null)}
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
});
