import { memo, useMemo, useState } from 'react';
import { CalendarDays, Clock, MapPin, QrCode, Users } from 'lucide-react';
import { DAYS_OF_WEEK, DayName, ScheduleSession } from '../../data/campusData';
import {
  FACULTY_GROUPS,
  FacultyGroupCode,
  GROUP_SCHEDULES,
} from '../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';

interface FacultyScheduleViewProps {
  member: FacultyMemberProfile;
  schedulesByGroup?: Record<FacultyGroupCode, ScheduleSession[]>;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  onOpenAttendanceForGroup: (group: FacultyGroupCode) => void;
}

export const FacultyScheduleView = memo(function FacultyScheduleView({
  member,
  schedulesByGroup,
  selectedGroup,
  onSelectGroup,
  onOpenAttendanceForGroup,
}: FacultyScheduleViewProps) {
  const isDoctor = member.role === 'Doctor';
  const [selectedDay, setSelectedDay] = useState<DayName | 'All'>('All');
  const [scopeFilter, setScopeFilter] = useState<'assigned' | 'group'>('assigned');
  const scheduleSource = schedulesByGroup ?? GROUP_SCHEDULES;

  const sessions = useMemo(() => {
    if (scopeFilter === 'group') {
      const list = scheduleSource[selectedGroup] || [];
      return list
        .filter((s) => (selectedDay === 'All' ? true : s.day === selectedDay))
        .map((s) => ({ ...s, group: selectedGroup }));
    }

    // Aggregate all sessions across all 10 groups for this faculty member's course & role type
    const collected: Array<ScheduleSession & { group: FacultyGroupCode }> = [];
    for (const grp of FACULTY_GROUPS) {
      for (const s of scheduleSource[grp]) {
        if (selectedDay !== 'All' && s.day !== selectedDay) continue;
        if (s.code !== member.courseCode) continue;
        const matchesRole = isDoctor
          ? s.type === 'Lecture' || s.type === 'Practical'
          : s.type === 'Lab' || s.type === 'Tutorial' || s.type === 'Practical';
        if (matchesRole) {
          collected.push({ ...s, group: grp });
        }
      }
    }
    if (collected.length === 0 && !isDoctor) {
      for (const grp of FACULTY_GROUPS) {
        for (const s of scheduleSource[grp]) {
          if (selectedDay !== 'All' && s.day !== selectedDay) continue;
          if (s.code !== member.courseCode) continue;
          collected.push({ ...s, group: grp });
        }
      }
    }
    return collected;
  }, [scopeFilter, selectedGroup, selectedDay, member.courseCode, isDoctor, scheduleSource]);

  return (
    <div className="space-y-4">
      {/* Scope Switcher */}
      <div
        className="p-1 rounded-[14px] grid grid-cols-2 gap-1"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
        }}
      >
        <button
          type="button"
          onClick={() => setScopeFilter('assigned')}
          className="py-2 px-3 rounded-[10px] text-[12px] font-sans font-semibold transition-all cursor-pointer"
          style={{
            backgroundColor: scopeFilter === 'assigned' ? 'var(--pill-active-bg)' : 'transparent',
            color: scopeFilter === 'assigned' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
          }}
        >
          {isDoctor ? `My ${member.courseCode} Lectures` : `My ${member.courseCode} Labs & Sections`}
        </button>
        <button
          type="button"
          onClick={() => setScopeFilter('group')}
          className="py-2 px-3 rounded-[10px] text-[12px] font-sans font-semibold transition-all cursor-pointer"
          style={{
            backgroundColor: scopeFilter === 'group' ? 'var(--pill-active-bg)' : 'transparent',
            color: scopeFilter === 'group' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
          }}
        >
          Group {selectedGroup} Full Timetable
        </button>
      </div>

      {/* Group Selector when viewing Group Timetable */}
      {scopeFilter === 'group' && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {FACULTY_GROUPS.map((grp) => {
            const active = grp === selectedGroup;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => onSelectGroup(grp)}
                className="px-3 py-1.5 rounded-full text-[11.5px] font-sans font-semibold shrink-0 transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--pill-active-bg)' : 'var(--pill-inactive-bg)',
                  color: active ? 'var(--pill-active-text)' : 'var(--pill-inactive-text)',
                  border: active ? '1px solid transparent' : '1px solid var(--pill-inactive-border)',
                }}
              >
                {grp}
              </button>
            );
          })}
        </div>
      )}

      {/* Day Filter Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(['All', ...DAYS_OF_WEEK] as const).map((day) => {
          const active = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className="px-3 py-1.5 rounded-[10px] text-[11.5px] font-sans font-semibold shrink-0 transition-all cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--btn-primary-bg)' : 'var(--bg-card)',
                color: active ? 'var(--btn-primary-text)' : 'var(--text-secondary)',
                border: active ? '1px solid transparent' : '1px solid var(--border-color)',
              }}
            >
              {day === 'All' ? 'All Days' : day.slice(0, 3)}
            </button>
          );
        })}
      </div>

      {/* Sessions List */}
      {sessions.length === 0 ? (
        <div
          className="rounded-[18px] p-6 text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <CalendarDays className="w-8 h-8 mx-auto mb-2 text-[var(--text-secondary)] opacity-60" />
          <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
            No {isDoctor ? 'lectures' : 'lab or tutorial sessions'} scheduled on this day
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <article
              key={`${session.group}-${session.id}`}
              className="rounded-[18px] p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10.5px] font-sans font-bold uppercase tracking-wide"
                      style={{
                        backgroundColor: 'var(--bg-card-secondary)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {session.code}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-md text-[10.5px] font-sans font-semibold"
                      style={{
                        backgroundColor: 'var(--status-bg)',
                        color: 'var(--status-text)',
                      }}
                    >
                      {session.type}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-sans font-semibold bg-[var(--bg-subcard)] text-[var(--text-accent)]">
                      Group {session.group}
                    </span>
                  </div>
                  <h3 className="text-[14.5px] font-sans font-bold text-[var(--text-primary)] mt-1.5 leading-snug">
                    {session.title}
                  </h3>
                </div>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)] shrink-0">
                  {session.day}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-sans text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                  {session.startTime} – {session.endTime}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                  {session.location}
                </span>
              </div>

              <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-sans text-[var(--text-secondary)] truncate">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  {session.instructor}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenAttendanceForGroup(session.group)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[11px] font-sans font-semibold shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Open Session
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
});
