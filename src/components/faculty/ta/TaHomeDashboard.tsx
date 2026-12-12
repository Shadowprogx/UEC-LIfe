import { memo, useMemo } from 'react';
import {
  Bell,
  Calendar,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Moon,
  QrCode,
  Sun,
  Users,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import {
  AssignmentItem,
  OutlookMessage,
  ScheduleSession,
} from '../../../data/campusData';
import { CURRENT_SEMESTER_WEEK } from '../../../data/courseSessionsData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
} from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import type { TaMainTab } from './TaBottomNav';

interface TaHomeDashboardProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  schedulesByGroup: Record<FacultyGroupCode, ScheduleSession[]>;
  studentAssignments: AssignmentItem[];
  outlookMessages: OutlookMessage[];
  pendingOfficeHoursCount: number;
  onNavigate: (tab: TaMainTab) => void;
  onOpenSectionForGroup: (group: FacultyGroupCode, sessionNumber?: number) => void;
}

export const TaHomeDashboard = memo(function TaHomeDashboard({
  member,
  selectedGroup,
  schedulesByGroup,
  studentAssignments,
  outlookMessages,
  pendingOfficeHoursCount,
  onNavigate,
  onOpenSectionForGroup,
}: TaHomeDashboardProps) {
  const { isDark, toggleTheme } = useTheme();

  // Resolve lab time/location for the currently selected group
  const activeGroupSession = useMemo(() => {
    const list = schedulesByGroup[selectedGroup] || [];
    const labMatch = list.find(
      (s) =>
        s.code === member.courseCode &&
        (s.type === 'Lab' || s.type === 'Tutorial' || s.type === 'Practical')
    );
    if (labMatch) return labMatch;
    return list.find((s) => s.code === member.courseCode) || null;
  }, [schedulesByGroup, selectedGroup, member.courseCode]);

  const assignedGroups = member.assignedGroups ?? FACULTY_GROUPS.slice(0, 3);
  const totalAssignedStudents = useMemo(
    () =>
      assignedGroups.reduce(
        (sum, grp) => sum + (FACULTY_STUDENTS_BY_GROUP[grp]?.length ?? 0),
        0
      ),
    [assignedGroups]
  );

  const courseAssignmentsCount = useMemo(() => {
    const exact = studentAssignments.filter((a) => a.courseCode === member.courseCode);
    return exact.length > 0 ? exact.length : studentAssignments.length;
  }, [studentAssignments, member.courseCode]);
  const unreadMessagesCount = useMemo(
    () => outlookMessages.filter((m) => m.unread).length,
    [outlookMessages]
  );
  const activeGroupStudentCount = FACULTY_STUDENTS_BY_GROUP[selectedGroup]?.length ?? 12;

  const cardBg = isDark ? 'rgba(24, 29, 66, 0.92)' : 'var(--bg-card)';
  const cardBorder = isDark ? 'rgba(148, 163, 214, 0.22)' : 'var(--border-color)';
  const goldAccent = isDark ? '#F2C94C' : '#332052';

  const workspaceTiles = [
    {
      title: 'Sections',
      meta: `14 Weeks · Group ${selectedGroup}`,
      icon: CalendarDays,
      onClick: () => onNavigate('sections'),
    },
    {
      title: 'Students',
      meta: `${totalAssignedStudents} Students · ${assignedGroups.length} Groups`,
      icon: Users,
      onClick: () => onNavigate('students'),
    },
    {
      title: 'Assignments',
      meta: `${courseAssignmentsCount} Tasks · Add & Grade`,
      icon: ClipboardList,
      onClick: () => onNavigate('assignments'),
    },
    {
      title: 'Inbox & Q&A',
      meta: `${unreadMessagesCount} Mail · ${pendingOfficeHoursCount} Q&A`,
      icon: Mail,
      onClick: () => onNavigate('messages'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Course Hero Header (Same UEC Royal Navy & Gold Identity) */}
      <header
        className={`relative -mx-4 -mt-4 px-4 pt-4 pb-5 overflow-hidden text-white ${
          isDark ? '' : 'rounded-b-[24px] shadow-md'
        }`}
      >
        <img
          src={member.courseImage}
          alt={member.courseTitle}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(13, 17, 43, 0.62) 0%, rgba(13, 17, 43, 0.44) 44%, rgba(13, 17, 43, 0.88) 84%, #0E122E 100%)'
              : 'linear-gradient(180deg, rgba(18, 24, 62, 0.58) 0%, rgba(18, 24, 62, 0.44) 46%, rgba(18, 24, 62, 0.88) 100%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <img
            src="/assets/aistudio/uec_logo_official_d32b3238.png"
            alt="University of East Capital"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-9 w-auto object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
          />

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('more')}
              className="px-3 py-1.5 rounded-[12px] text-right cursor-pointer transition-opacity hover:opacity-90 backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(18, 24, 62, 0.58)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
              }}
            >
              <p className="text-[11px] font-sans font-bold text-white leading-tight whitespace-nowrap">
                {member.courseCode}
              </p>
              <p className="text-[10px] font-sans text-white/80 leading-tight tabular-nums whitespace-nowrap">
                {member.id}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('messages')}
              aria-label="Open Student Gmail"
              className="relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90 backdrop-blur-md text-white"
              style={{
                backgroundColor: 'rgba(18, 24, 62, 0.58)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
              }}
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.85} />
              {unreadMessagesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F2C94C] text-[#151936] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90 backdrop-blur-md text-white"
              style={{
                backgroundColor: 'rgba(18, 24, 62, 0.58)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
              }}
            >
              {isDark ? <Sun className="w-[17px] h-[17px] text-[#F2C94C]" /> : <Moon className="w-[17px] h-[17px]" />}
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-6">
          <h1 className="text-[26px] font-serif font-bold leading-tight tracking-tight text-[#F2C94C] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
            {member.name}
          </h1>
          <p className="text-[12.5px] font-sans font-medium text-white/90 mt-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
            {member.courseTitle} ({member.courseCode}) · Active Group {selectedGroup}
          </p>
        </div>
      </header>

      {/* Zone 1: Focal Active Section Card */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11.5px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-secondary)]">
            Current Section
          </h2>
          <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
            Week {CURRENT_SEMESTER_WEEK} of 14
          </span>
        </div>

        <div
          className="rounded-[20px] p-4 space-y-3.5 shadow-lg"
          style={{
            background: isDark
              ? 'linear-gradient(145deg, rgba(44, 38, 98, 0.92) 0%, rgba(25, 29, 72, 0.96) 100%)'
              : 'linear-gradient(145deg, #27225B 0%, #19204D 100%)',
            border: isDark
              ? '1px solid rgba(242, 201, 76, 0.34)'
              : '1px solid rgba(223, 208, 184, 0.36)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-sans font-bold tracking-wider uppercase text-[#F2C94C]">
                <Calendar className="w-3.5 h-3.5" />
                {member.courseCode} · Group {selectedGroup}
              </p>
              <h3 className="text-[19px] font-sans font-extrabold text-white leading-snug">
                Section {CURRENT_SEMESTER_WEEK}
              </h3>
              {activeGroupSession && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-sans text-white/80 pt-0.5">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#F2C94C]" />
                    {activeGroupSession.startTime} – {activeGroupSession.endTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F2C94C]" />
                    {activeGroupSession.location}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              <div className="w-7 h-7 rounded-full flex items-center justify-center bg-white/12 border border-[#F2C94C]/55 text-[#F2C94C]">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11.5px] font-sans font-semibold text-white/90 tabular-nums">
                {activeGroupStudentCount}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onOpenSectionForGroup(selectedGroup, CURRENT_SEMESTER_WEEK)}
              className="flex-1 h-10 px-3.5 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-extrabold tracking-wide cursor-pointer active:scale-[0.98] transition-transform whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #F5D260 0%, #E2B333 100%)',
                color: '#151936',
              }}
            >
              <QrCode className="w-4 h-4 shrink-0" />
              Open Section {CURRENT_SEMESTER_WEEK}
            </button>

            <button
              type="button"
              onClick={() => onOpenSectionForGroup(selectedGroup)}
              className="h-10 px-3.5 rounded-[11px] text-[12px] font-sans font-semibold text-white/95 bg-white/10 hover:bg-white/16 border border-white/20 cursor-pointer transition-colors whitespace-nowrap"
            >
              All 14
            </button>
          </div>
        </div>
      </section>

      {/* Zone 2: Clean 2x2 Workspace Menu (Zero Duplicate Cards) */}
      <section className="space-y-2.5">
        <h2 className="text-[11.5px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-secondary)]">
          Workspace
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          {workspaceTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.title}
                type="button"
                onClick={tile.onClick}
                className="rounded-[18px] p-3.5 text-left flex flex-col justify-between gap-3 cursor-pointer transition-opacity hover:opacity-90 active:scale-[0.99]"
                style={{
                  backgroundColor: cardBg,
                  border: `1px solid ${cardBorder}`,
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isDark
                        ? 'rgba(242, 201, 76, 0.14)'
                        : 'var(--bg-subcard)',
                      color: goldAccent,
                    }}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                </div>

                <div>
                  <h3 className="text-[14px] font-sans font-bold text-[var(--text-primary)] leading-tight">
                    {tile.title}
                  </h3>
                  <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-0.5 tabular-nums truncate">
                    {tile.meta}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Zone 3: TA's 3 Assigned Groups (Square Cards -> Opens 14 Sections) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11.5px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-secondary)]">
            My Groups ({(member.assignedGroups ?? FACULTY_GROUPS.slice(0, 3)).length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('sections')}
            className="text-[11px] font-sans font-semibold cursor-pointer"
            style={{ color: goldAccent }}
          >
            All Sections
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(member.assignedGroups ?? FACULTY_GROUPS.slice(0, 3)).map((grp) => {
            const count = FACULTY_STUDENTS_BY_GROUP[grp]?.length ?? 0;
            const isSelected = grp === selectedGroup;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => onOpenSectionForGroup(grp)}
                className="aspect-square rounded-[20px] p-3 flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-transform active:scale-[0.97] hover:opacity-95"
                style={{
                  backgroundColor: cardBg,
                  border: isSelected
                    ? isDark
                      ? '1.5px solid rgba(242, 201, 76, 0.72)'
                      : '1.5px solid var(--border-tan)'
                    : `1px solid ${cardBorder}`,
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span
                  className="text-[10px] font-sans font-bold tracking-[0.08em] uppercase"
                  style={{ color: goldAccent }}
                >
                  Group
                </span>
                <span className="text-[28px] font-serif font-extrabold text-[var(--text-primary)] leading-none">
                  {grp}
                </span>
                <span className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums mt-0.5">
                  {count} Students
                </span>
                <span className="text-[9.5px] font-sans font-medium text-[var(--text-secondary)] tabular-nums">
                  14 Sections
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
});
