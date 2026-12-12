import { useCallback, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Mail,
  Users,
} from 'lucide-react';
import type {
  AssignmentItem,
  CourseExtras,
  CourseQuizItem,
  OutlookMessage,
  ScheduleSession,
} from '../../data/campusData';
import { CURRENT_SEMESTER_WEEK } from '../../data/courseSessionsData';
import {
  FACULTY_GROUPS,
  FacultyGroupCode,
  GROUP_SCHEDULES,
  TOTAL_FACULTY_STUDENTS,
} from '../../data/facultyGroupsData';
import {
  computeTotalScore,
  CourseScoreBreakdown,
  GpaCourseRow,
} from '../../data/gpaData';
import {
  FACULTY_DOCTORS,
  FACULTY_TAS,
  FacultyMemberProfile,
  resolveFacultyMember,
} from '../../data/facultyPortalData';
import { FacultyBottomNav, FacultyTab } from './FacultyBottomNav';
import {
  FacultyCourseSessionsView,
  SessionFocusRequest,
} from './FacultyCourseSessionsView';
import { FacultyGradesView } from './FacultyGradesView';
import { FacultyHeader } from './FacultyHeader';
import { FacultyMessagesView } from './FacultyMessagesView';

interface FacultyPortalProps {
  role: 'Doctor' | 'Teaching Assistant';
  facultyId: string;
  schedulesByGroup: Record<FacultyGroupCode, ScheduleSession[]>;
  courseExtrasByCode: Record<string, CourseExtras>;
  studentGpaCourses: GpaCourseRow[];
  onUpdateStudentCourseGrade: (
    courseCode: string,
    scores: CourseScoreBreakdown,
    feedback: string
  ) => void;
  studentAssignments: AssignmentItem[];
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  onAddQuiz: (courseCode: string, quiz: CourseQuizItem) => void;
  onDeleteQuiz?: (courseCode: string, quizId: string) => void;
  onGradeQuiz: (courseCode: string, quizId: string, score: number) => void;
  onSyncPrimaryStudentAttendance: (
    courseCode: string,
    group: FacultyGroupCode,
    status: 'Present' | 'Absent',
    sessionTitle?: string,
    sessionType?: 'Lecture' | 'Section'
  ) => void;
  onSyncPrimaryStudentBonus?: (courseCode: string, bonusPoints: number, note?: string) => void;
  studentOutlookMessages: OutlookMessage[];
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
  onSignOut: () => void;
}

export function FacultyPortal({
  role,
  facultyId,
  schedulesByGroup,
  courseExtrasByCode,
  studentGpaCourses,
  onUpdateStudentCourseGrade,
  studentAssignments,
  onGradeAssignment,
  onAddQuiz,
  onDeleteQuiz,
  onGradeQuiz,
  onSyncPrimaryStudentAttendance,
  onSyncPrimaryStudentBonus,
  studentOutlookMessages,
  onSendStudentMessage,
  onSignOut,
}: FacultyPortalProps) {
  const isDoctor = role === 'Doctor';
  const availableMembers = isDoctor ? FACULTY_DOCTORS : FACULTY_TAS;

  const [member, setMember] = useState<FacultyMemberProfile>(() =>
    resolveFacultyMember(role, facultyId)
  );
  const [activeTab, setActiveTab] = useState<FacultyTab>('overview');
  const [selectedGroup, setSelectedGroup] = useState<FacultyGroupCode>('C2');
  const [sessionFocusRequest, setSessionFocusRequest] = useState<SessionFocusRequest | null>(null);

  const handleOpenSessionForGroup = useCallback(
    (group: FacultyGroupCode, sessionNumber?: number) => {
      setSelectedGroup(group);
      setSessionFocusRequest({
        group,
        sessionNumber: sessionNumber ?? CURRENT_SEMESTER_WEEK,
        innerTab: 'attendance',
        token: Date.now(),
      });
      setActiveTab('sessions');
    },
    []
  );

  const handleSelectTab = useCallback((tab: FacultyTab) => {
    if (tab === 'sessions') {
      setSessionFocusRequest(null);
    }
    setActiveTab(tab);
  }, []);

  const scheduleSource = schedulesByGroup ?? GROUP_SCHEDULES;

  const upcomingSessions = useMemo(() => {
    const collected: Array<ScheduleSession & { group: FacultyGroupCode }> = [];
    for (const grp of FACULTY_GROUPS) {
      for (const s of scheduleSource[grp] || []) {
        if (s.code !== member.courseCode) continue;
        const matchesRole = isDoctor
          ? s.type === 'Lecture' || s.type === 'Practical'
          : s.type === 'Lab' || s.type === 'Tutorial' || s.type === 'Practical';
        if (matchesRole) {
          collected.push({ ...s, group: grp });
        }
      }
    }
    return collected;
  }, [member.courseCode, isDoctor, scheduleSource]);

  const syncedCourse = useMemo(
    () => studentGpaCourses.find((c) => c.code === member.courseCode) || studentGpaCourses[0],
    [studentGpaCourses, member.courseCode]
  );

  const activeCourseExtras = courseExtrasByCode[member.courseCode];
  const quizCount = activeCourseExtras?.quizzes.length ?? 0;

  const submittedAssignmentsCount = useMemo(
    () => studentAssignments.filter((a) => a.status === 'Submitted' && !a.score).length,
    [studentAssignments]
  );

  return (
    <div
      className="min-h-screen min-h-dvh w-full flex flex-col pb-24"
      style={{ background: 'var(--bg-primary)' }}
    >
      <FacultyHeader
        member={member}
        availableMembers={availableMembers}
        onSwitchMember={setMember}
        onSignOut={onSignOut}
      />

      <main className="flex-1 px-4 pt-5 space-y-4">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* KPI Overview Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-[18px] p-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Total Students
                  </span>
                  <Users className="w-4 h-4 text-[var(--text-accent)]" />
                </div>
                <p className="text-[24px] font-serif font-bold text-[var(--text-primary)] mt-1 tabular-nums leading-none">
                  {TOTAL_FACULTY_STUDENTS}
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-1.5">
                  {FACULTY_GROUPS.length} Groups (A1 – C3)
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSelectTab('sessions')}
                className="rounded-[18px] p-4 text-left cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    {isDoctor ? 'Course Lectures' : 'Course Sections'}
                  </span>
                  <CalendarDays className="w-4 h-4 text-[var(--text-accent)]" />
                </div>
                <p className="text-[24px] font-serif font-bold text-[var(--text-primary)] mt-1 tabular-nums leading-none">
                  14
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-1.5 truncate tabular-nums">
                  Week {CURRENT_SEMESTER_WEEK} · {quizCount} Quizzes
                </p>
              </button>

              <div
                className="rounded-[18px] p-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    ID 26100477 Score
                  </span>
                  <Award className="w-4 h-4 text-[var(--text-accent)]" />
                </div>
                <p className="text-[24px] font-serif font-bold text-[var(--text-primary)] mt-1 tabular-nums leading-none">
                  {syncedCourse ? computeTotalScore(syncedCourse.scores) : 90}
                  <span className="text-[13px] font-sans font-semibold text-[var(--text-secondary)]">
                    /100
                  </span>
                </p>
                <p className="text-[11px] font-sans text-[var(--status-text)] font-semibold mt-1.5">
                  Grade {syncedCourse?.grade ?? 'A'}
                </p>
              </div>

              <div
                className="rounded-[18px] p-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Assignments
                  </span>
                  <BookOpen className="w-4 h-4 text-[var(--text-accent)]" />
                </div>
                <p className="text-[24px] font-serif font-bold text-[var(--text-primary)] mt-1 tabular-nums leading-none">
                  {studentAssignments.length}
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-1.5 tabular-nums">
                  {submittedAssignmentsCount} pending
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <section
              className="rounded-[20px] p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15.5px] font-serif font-bold text-[var(--text-primary)]">
                  {isDoctor ? 'Doctor Tools' : 'TA Tools'}
                </h2>
                <GraduationCap className="w-4 h-4 text-[var(--text-accent)]" />
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectTab('sessions')}
                  className="w-full rounded-[14px] p-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <CalendarDays className="w-4 h-4" />
                    </span>
                    <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                      {isDoctor
                        ? '14 Lectures · Attendance & Quizzes'
                        : '14 Sections · Attendance & Quizzes'}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectTab('grades')}
                  className="w-full rounded-[14px] p-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-card-secondary)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                    </span>
                    <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                      {isDoctor ? 'Course Gradebook' : 'Grade Labs & Assignments'}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectTab('messages')}
                  className="w-full rounded-[14px] p-3 flex items-center justify-between gap-3 text-left cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-card-accent)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Mail className="w-4 h-4" />
                    </span>
                    <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                      Gmail Broadcast
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                </button>
              </div>
            </section>

            {/* Upcoming Scheduled Sessions */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                  {isDoctor ? 'Upcoming Lectures' : 'Upcoming Sections'}
                </h2>
                <button
                  type="button"
                  onClick={() => handleSelectTab('sessions')}
                  className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] cursor-pointer"
                >
                  All 14
                </button>
              </div>

              {upcomingSessions.slice(0, 3).map((s) => (
                <div
                  key={`${s.group}-${s.id}`}
                  className="rounded-[16px] p-3.5 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                      <span>Group {s.group}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {s.day} · {s.startTime}
                      </span>
                    </div>
                    <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate mt-0.5">
                      {isDoctor ? `Lecture ${CURRENT_SEMESTER_WEEK}` : `Section ${CURRENT_SEMESTER_WEEK}`} · {s.title}
                    </p>
                    <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
                      {s.location}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenSessionForGroup(s.group, CURRENT_SEMESTER_WEEK)}
                    aria-label={`Open Lecture ${CURRENT_SEMESTER_WEEK} for Group ${s.group}`}
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <ClipboardCheck className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </section>
          </div>
        )}

        {activeTab === 'sessions' && (
          <FacultyCourseSessionsView
            member={member}
            schedulesByGroup={scheduleSource}
            courseExtras={activeCourseExtras}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            onAddQuiz={onAddQuiz}
            onDeleteQuiz={onDeleteQuiz}
            onGradeQuiz={onGradeQuiz}
            onSyncPrimaryStudentAttendance={onSyncPrimaryStudentAttendance}
            onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
            focusRequest={sessionFocusRequest}
          />
        )}

        {activeTab === 'grades' && (
          <FacultyGradesView
            member={member}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            studentGpaCourses={studentGpaCourses}
            onUpdateStudentCourseGrade={onUpdateStudentCourseGrade}
            studentAssignments={studentAssignments}
            onGradeAssignment={onGradeAssignment}
            onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
          />
        )}

        {activeTab === 'messages' && (
          <FacultyMessagesView
            member={member}
            selectedGroup={selectedGroup}
            onSendStudentMessage={onSendStudentMessage}
            sentMessages={studentOutlookMessages}
          />
        )}
      </main>

      <FacultyBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        role={role}
        pendingSubmissionsCount={submittedAssignmentsCount}
      />
    </div>
  );
}
