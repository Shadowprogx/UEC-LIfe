import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import type {
  AssignmentItem,
  CourseExtras,
  CourseQuizItem,
  CourseSectionMaterial,
  OutlookMessage,
  ScheduleSession,
} from '../../../data/campusData';
import {
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  PRIMARY_STUDENT_ID,
} from '../../../data/facultyGroupsData';
import type { CourseScoreBreakdown, GpaCourseRow } from '../../../data/gpaData';
import {
  FacultyMemberProfile,
  resolveFacultyMember,
} from '../../../data/facultyPortalData';
import {
  FacultyCourseSessionsView,
  SessionFocusRequest,
} from '../FacultyCourseSessionsView';
import { FacultyMessagesView } from '../FacultyMessagesView';
import { TaAssignmentsView, StudentTaskGradeEntry } from './TaAssignmentsView';
import { TaBottomNav, TaMainTab } from './TaBottomNav';
import { TaGradesHubView } from './TaGradesHubView';
import { TaHomeDashboard } from './TaHomeDashboard';
import { TaMaterialsView } from './TaMaterialsView';
import { TaMoreView } from './TaMoreView';
import { OfficeHourRequest, TaOfficeHoursView } from './TaOfficeHoursView';
import { TaScheduleView } from './TaScheduleView';
import { TaStudentsView } from './TaStudentsView';
import { PortalSkeleton } from '../../ui/PortalSkeleton';
import { lazyWithRetry } from '../../../utils/lazyRetry';

const CampusMapView = lazyWithRetry(() =>
  import('../../campus/CampusMapView').then((m) => ({ default: m.CampusMapView }))
);
const CafeteriaView = lazyWithRetry(() =>
  import('../../CafeteriaView').then((m) => ({ default: m.CafeteriaView }))
);

const c2Primary = FACULTY_STUDENTS_BY_GROUP.C2[0];
const c2Second = FACULTY_STUDENTS_BY_GROUP.C2[1];
const c1First = FACULTY_STUDENTS_BY_GROUP.C1[0];

const INITIAL_OFFICE_REQUESTS: OfficeHourRequest[] = [
  {
    id: 'oh-1',
    studentName: c2Primary?.name ?? 'Shady Walid Taha Ahmed',
    studentId: c2Primary?.universityId ?? PRIMARY_STUDENT_ID,
    group: 'C2',
    topic: 'Pointer matrix lab debugging & assignment question',
    requestedTime: 'Tomorrow · 01:15 PM',
    status: 'Pending',
  },
  {
    id: 'oh-2',
    studentName: c2Second?.name ?? 'Abdullah Ahmed Abdelhalim Othman',
    studentId: c2Second?.universityId ?? '26100297',
    group: 'C2',
    topic: 'Quiz 2 revision sheet problem #4 clarification',
    requestedTime: 'Tomorrow · 01:45 PM',
    status: 'Pending',
  },
  {
    id: 'oh-3',
    studentName: c1First?.name ?? 'Ahmed Mohsen Mohamed Abdulmajeed',
    studentId: c1First?.universityId ?? '26100594',
    group: 'C1',
    topic: 'Makeup lab attendance verification',
    requestedTime: 'Wednesday · 12:30 PM',
    status: 'Approved',
  },
];

interface TeachingAssistantPortalProps {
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
  onCreateAssignment: (assignment: AssignmentItem) => void;
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  onAddSectionMaterial: (courseCode: string, material: CourseSectionMaterial) => void;
  onDeleteSectionMaterial: (courseCode: string, materialId: string) => void;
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

const SUBVIEW_TITLES: Partial<Record<TaMainTab, string>> = {
  schedule: 'Academic Schedule',
  sections: 'Sections',
  students: 'Students',
  assignments: 'Assignments',
  gradebook: 'Grades',
  materials: 'Course Files',
  messages: 'Student Gmail',
  'office-hours': 'Office Hours',
  more: 'More',
};

const MORE_SUBPAGES: ReadonlySet<TaMainTab> = new Set([
  'gradebook',
  'materials',
  'messages',
  'office-hours',
  'map',
  'cafeteria',
]);

export function TeachingAssistantPortal({
  facultyId,
  schedulesByGroup,
  courseExtrasByCode,
  studentGpaCourses,
  onUpdateStudentCourseGrade,
  studentAssignments,
  onCreateAssignment,
  onGradeAssignment,
  onAddSectionMaterial,
  onDeleteSectionMaterial,
  onAddQuiz,
  onDeleteQuiz,
  onGradeQuiz,
  onSyncPrimaryStudentAttendance,
  onSyncPrimaryStudentBonus,
  studentOutlookMessages,
  onSendStudentMessage,
  onSignOut,
}: TeachingAssistantPortalProps) {
  const { isDark, toggleTheme } = useTheme();
  const [member, setMember] = useState<FacultyMemberProfile>(() =>
    resolveFacultyMember('Teaching Assistant', facultyId)
  );
  const [activeTab, setActiveTab] = useState<TaMainTab>('home');
  const [previousTab, setPreviousTab] = useState<TaMainTab>('home');
  const [selectedGroup, setSelectedGroup] = useState<FacultyGroupCode>('C2');
  const [sessionFocusRequest, setSessionFocusRequest] = useState<SessionFocusRequest | null>(null);
  const [groupPickerToken, setGroupPickerToken] = useState<number>(0);
  const [studentsGroupPickerToken, setStudentsGroupPickerToken] = useState<number>(0);
  const [assignmentsResetToken, setAssignmentsResetToken] = useState<number>(0);
  const [studentTaskGrades, setStudentTaskGrades] = useState<Record<string, StudentTaskGradeEntry>>(
    {}
  );
  const [officeRequests, setOfficeRequests] = useState<OfficeHourRequest[]>(INITIAL_OFFICE_REQUESTS);
  const childBackHandlerRef = useRef<(() => boolean) | null>(null);

  const registerChildBackHandler = useCallback((handler: (() => boolean) | null) => {
    childBackHandlerRef.current = handler;
  }, []);

  const handleSaveStudentTaskGrade = useCallback(
    (studentId: string, assignmentId: string, score: string, feedback: string) => {
      const key = `${studentId}-${assignmentId}`;
      setStudentTaskGrades((prev) => ({
        ...prev,
        [key]: { studentId, score, feedback },
      }));
    },
    []
  );

  const syncedHwScoresByStudentId = useMemo(() => {
    const totals: Record<string, { sum: number; count: number }> = {};
    for (const entry of Object.values(studentTaskGrades)) {
      if (!entry.studentId || !entry.score) continue;
      const match = entry.score.trim().match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?/);
      if (!match) continue;
      const num = Number(match[1]);
      const denom = match[2] ? Number(match[2]) : 10;
      if (!Number.isFinite(num) || !Number.isFinite(denom) || denom <= 0) continue;
      const normalized = Math.max(0, Math.min(10, Math.round((num / denom) * 10 * 2) / 2));
      if (!totals[entry.studentId]) totals[entry.studentId] = { sum: 0, count: 0 };
      totals[entry.studentId].sum += normalized;
      totals[entry.studentId].count += 1;
    }
    const result: Record<string, number> = {};
    for (const [studentId, { sum, count }] of Object.entries(totals)) {
      result[studentId] = Math.round((sum / count) * 2) / 2;
    }
    return result;
  }, [studentTaskGrades]);

  const navigateTo = useCallback(
    (tab: TaMainTab) => {
      childBackHandlerRef.current = null;
      if (tab === 'sections') {
        setSessionFocusRequest(null);
        setGroupPickerToken((t) => t + 1);
      }
      if (tab === 'students') {
        setStudentsGroupPickerToken((t) => t + 1);
      }
      if (tab === 'assignments') {
        setAssignmentsResetToken((t) => t + 1);
      }
      setPreviousTab(activeTab);
      setActiveTab(tab);
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
    },
    [activeTab]
  );

  const handleBack = useCallback(() => {
    if (childBackHandlerRef.current && childBackHandlerRef.current()) {
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
      return;
    }
    if (MORE_SUBPAGES.has(activeTab)) {
      const target =
        previousTab === 'home' || previousTab === 'assignments' ? previousTab : 'more';
      setActiveTab(target);
    } else {
      setActiveTab('home');
    }
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [activeTab, previousTab]);

  const handleOpenSectionForGroup = useCallback(
    (group: FacultyGroupCode, sessionNumber?: number) => {
      childBackHandlerRef.current = null;
      setSelectedGroup(group);
      setGroupPickerToken(0);
      setSessionFocusRequest({
        group,
        sessionNumber,
        innerTab: 'attendance',
        token: Date.now(),
      });
      setPreviousTab(activeTab);
      setActiveTab('sections');
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
    },
    [activeTab]
  );

  const handleSwitchTaMember = useCallback((nextMember: FacultyMemberProfile) => {
    setMember(nextMember);
    const groups = nextMember.assignedGroups;
    if (groups && groups.length > 0) {
      setSelectedGroup((prev) => (groups.includes(prev) ? prev : groups.includes('C2') ? 'C2' : groups[0]));
    }
  }, []);

  const handleUpdateOfficeStatus = useCallback((id: string, status: 'Approved' | 'Resolved') => {
    setOfficeRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }, []);

  const unreadMessagesCount = useMemo(
    () => studentOutlookMessages.filter((m) => m.unread).length,
    [studentOutlookMessages]
  );

  const pendingOfficeHoursCount = useMemo(
    () => officeRequests.filter((r) => r.status === 'Pending').length,
    [officeRequests]
  );

  const activeCourseExtras = courseExtrasByCode[member.courseCode];

  // Full-screen Campus Map or Cafeteria sub-views
  if (activeTab === 'map') {
    return (
      <Suspense fallback={<PortalSkeleton variant="subview" />}>
        <CampusMapView onBack={() => navigateTo('more')} />
      </Suspense>
    );
  }

  if (activeTab === 'cafeteria') {
    return (
      <Suspense fallback={<PortalSkeleton variant="subview" />}>
        <CafeteriaView
          studentId={member.id}
          defaultPhone="+20 100 458 2910"
          onBack={() => navigateTo('more')}
        />
      </Suspense>
    );
  }

  return (
    <div
      className="min-h-screen min-h-dvh w-full flex flex-col pb-28"
      style={{
        background: isDark
          ? 'linear-gradient(180deg, #0D112B 0%, #14193D 46%, #131232 100%)'
          : 'var(--bg-primary)',
      }}
    >
      {/* Compact Sticky Sub-Header for non-Home TA tabs */}
      {activeTab !== 'home' && (
        <header
          className="sticky top-0 z-30 px-4 h-[56px] flex items-center justify-between gap-2 backdrop-blur-md"
          style={{
            backgroundColor: isDark ? 'rgba(15, 19, 44, 0.92)' : 'rgba(249, 245, 235, 0.94)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer hover:opacity-80"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 text-center">
            <h1 className="text-[15px] font-serif font-bold text-[var(--text-primary)] truncate leading-tight">
              {SUBVIEW_TITLES[activeTab] || 'TA Portal'}
            </h1>
            <p className="text-[10px] font-sans font-semibold text-[var(--text-secondary)] truncate leading-tight mt-0.5">
              {activeTab === 'schedule'
                ? `${member.courseCode} · ${(member.assignedGroups ?? ['C1', 'C2', 'C3']).join(' · ')}`
                : `${member.courseCode} · Group ${selectedGroup}`}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-10 h-10 -mr-1 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer hover:opacity-80"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#F2C94C]" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>
      )}

      <main className={`flex-1 pt-4 ${activeTab === 'schedule' ? 'px-2.5' : 'px-4'}`}>
        {activeTab === 'home' && (
          <TaHomeDashboard
            member={member}
            selectedGroup={selectedGroup}
            schedulesByGroup={schedulesByGroup}
            studentAssignments={studentAssignments}
            outlookMessages={studentOutlookMessages}
            pendingOfficeHoursCount={pendingOfficeHoursCount}
            onNavigate={navigateTo}
            onOpenSectionForGroup={handleOpenSectionForGroup}
          />
        )}

        {activeTab === 'schedule' && (
          <TaScheduleView
            member={member}
            schedulesByGroup={schedulesByGroup}
            onOpenSectionForGroup={handleOpenSectionForGroup}
            registerBackHandler={registerChildBackHandler}
          />
        )}

        {activeTab === 'sections' && (
          <FacultyCourseSessionsView
            member={member}
            schedulesByGroup={schedulesByGroup}
            courseExtras={activeCourseExtras}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            onAddQuiz={onAddQuiz}
            onDeleteQuiz={onDeleteQuiz}
            onGradeQuiz={onGradeQuiz}
            onAddSectionMaterial={onAddSectionMaterial}
            onDeleteSectionMaterial={onDeleteSectionMaterial}
            onSyncPrimaryStudentAttendance={onSyncPrimaryStudentAttendance}
            onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
            focusRequest={sessionFocusRequest}
            resetToGroupPickerToken={groupPickerToken}
            registerBackHandler={registerChildBackHandler}
          />
        )}

        {activeTab === 'students' && (
          <TaStudentsView
            member={member}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            courseExtras={activeCourseExtras}
            studentGpaCourses={studentGpaCourses}
            studentAssignments={studentAssignments}
            onGradeAssignment={onGradeAssignment}
            studentTaskGrades={studentTaskGrades}
            onSaveStudentTaskGrade={handleSaveStudentTaskGrade}
            onSendStudentMessage={onSendStudentMessage}
            resetToGroupPickerToken={studentsGroupPickerToken}
            registerBackHandler={registerChildBackHandler}
          />
        )}

        {activeTab === 'assignments' && (
          <TaAssignmentsView
            member={member}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            studentAssignments={studentAssignments}
            onCreateAssignment={onCreateAssignment}
            onGradeAssignment={onGradeAssignment}
            studentTaskGrades={studentTaskGrades}
            onSaveStudentTaskGrade={handleSaveStudentTaskGrade}
            onOpenGradesPage={() => navigateTo('gradebook')}
            resetToken={assignmentsResetToken}
            registerBackHandler={registerChildBackHandler}
          />
        )}

        {activeTab === 'gradebook' && (
          <TaGradesHubView
            member={member}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            courseExtras={activeCourseExtras}
            studentGpaCourses={studentGpaCourses}
            onUpdateStudentCourseGrade={onUpdateStudentCourseGrade}
            studentAssignments={studentAssignments}
            onCreateAssignment={onCreateAssignment}
            onGradeAssignment={onGradeAssignment}
            onAddQuiz={onAddQuiz}
            onDeleteQuiz={onDeleteQuiz}
            onGradeQuiz={onGradeQuiz}
            onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
            syncedHwScoresByStudentId={syncedHwScoresByStudentId}
          />
        )}

        {activeTab === 'materials' && (
          <TaMaterialsView
            member={member}
            courseExtras={activeCourseExtras}
            selectedGroup={selectedGroup}
            onAddSectionMaterial={onAddSectionMaterial}
            onDeleteSectionMaterial={onDeleteSectionMaterial}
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

        {activeTab === 'office-hours' && (
          <TaOfficeHoursView
            member={member}
            requests={officeRequests}
            onUpdateRequestStatus={handleUpdateOfficeStatus}
            onSendStudentMessage={onSendStudentMessage}
          />
        )}

        {activeTab === 'more' && (
          <TaMoreView
            member={member}
            unreadMessagesCount={unreadMessagesCount}
            pendingOfficeHoursCount={pendingOfficeHoursCount}
            onSwitchMember={handleSwitchTaMember}
            onNavigate={navigateTo}
            onSignOut={onSignOut}
          />
        )}
      </main>

      <TaBottomNav
        activeTab={activeTab}
        onSelectTab={navigateTo}
        moreBadgeCount={pendingOfficeHoursCount}
      />
    </div>
  );
}
