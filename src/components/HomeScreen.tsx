import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AssignmentItem,
  CourseExtras,
  INITIAL_ASSIGNMENTS,
  INITIAL_OUTLOOK_MESSAGES,
  INITIAL_PADEL_RESERVATIONS,
  OutlookMessage,
  PadelReservation,
  ScheduleSession,
  SessionAttendanceStatus,
} from '../data/campusData';
import {
  FacultyGroupCode,
  findFacultyStudentByUniversityId,
  GROUP_SCHEDULES,
  isFacultyGroupCode,
} from '../data/facultyGroupsData';
import {
  computeSemesterStats,
  GpaCourseRow,
  INITIAL_GPA_COURSES,
} from '../data/gpaData';
import { DEFAULT_AVATAR_URL, StudentProfile } from '../types/student';
import { useTheme } from '../context/ThemeContext';
import {
  formatLiveSubmissionStamp,
  getNextUpcomingLecture,
  useLiveClock,
} from '../hooks/useLiveClock';
import { BottomNavBar } from './home/BottomNavBar';
import { HomeDashboard } from './home/HomeDashboard';
import { HomeHeader } from './home/HomeHeader';
import type { AppView } from './home/types';
import { scheduleIdleTask } from '../utils/idleTask';
import { lazyWithRetry, prefetchSafely } from '../utils/lazyRetry';
import { AppErrorBoundary } from './ui/AppErrorBoundary';
import { PortalSkeleton } from './ui/PortalSkeleton';

// Lazy-loaded feature views (code-split into separate chunks)
const loadScheduleView = () => import('./ScheduleView');
const loadCafeteriaView = () => import('./CafeteriaView');
const loadLecturesView = () => import('./academics/LecturesView');
const loadAssignmentsView = () => import('./academics/AssignmentsView');
const loadPadelBookingView = () => import('./campus/PadelBookingView');
const loadCampusLifeView = () => import('./campus/CampusLifeView');
const loadGpaCalculatorView = () => import('./GpaCalculatorView');
const loadQrScannerView = () => import('./campus/QrScannerView');
const loadCampusMapView = () => import('./campus/CampusMapView');
const loadMoreView = () => import('./campus/MoreView');
const loadProfileView = () => import('./ProfileView');
const loadOutlookNotificationsView = () => import('./OutlookNotificationsView');

const ScheduleView = lazyWithRetry(() =>
  loadScheduleView().then((m) => ({ default: m.ScheduleView }))
);
const CafeteriaView = lazyWithRetry(() =>
  loadCafeteriaView().then((m) => ({ default: m.CafeteriaView }))
);
const LecturesView = lazyWithRetry(() =>
  loadLecturesView().then((m) => ({ default: m.LecturesView }))
);
const AssignmentsView = lazyWithRetry(() =>
  loadAssignmentsView().then((m) => ({ default: m.AssignmentsView }))
);
const PadelBookingView = lazyWithRetry(() =>
  loadPadelBookingView().then((m) => ({ default: m.PadelBookingView }))
);
const CampusLifeView = lazyWithRetry(() =>
  loadCampusLifeView().then((m) => ({ default: m.CampusLifeView }))
);
const GpaCalculatorView = lazyWithRetry(() =>
  loadGpaCalculatorView().then((m) => ({ default: m.GpaCalculatorView }))
);
const QrScannerView = lazyWithRetry(() =>
  loadQrScannerView().then((m) => ({ default: m.QrScannerView }))
);
const CampusMapView = lazyWithRetry(() =>
  loadCampusMapView().then((m) => ({ default: m.CampusMapView }))
);
const MoreView = lazyWithRetry(() =>
  loadMoreView().then((m) => ({ default: m.MoreView }))
);
const ProfileView = lazyWithRetry(() =>
  loadProfileView().then((m) => ({ default: m.ProfileView }))
);
const OutlookNotificationsView = lazyWithRetry(() =>
  loadOutlookNotificationsView().then((m) => ({ default: m.OutlookNotificationsView }))
);

function ViewFallback() {
  return <PortalSkeleton variant="subview" />;
}

interface HomeScreenProps {
  studentId: string;
  role: string;
  schedulesByGroup?: Record<FacultyGroupCode, ScheduleSession[]>;
  onUpdateSchedulesByGroup?: React.Dispatch<
    React.SetStateAction<Record<FacultyGroupCode, ScheduleSession[]>>
  >;
  courseExtrasByCode?: Record<string, CourseExtras>;
  outlookMessages?: OutlookMessage[];
  onMarkMailRead?: (id: string) => void;
  onMarkAllMailRead?: () => void;
  gpaCourses?: GpaCourseRow[];
  assignments?: AssignmentItem[];
  onSubmitAssignment?: (
    id: string,
    fileInfo: { fileName: string; fileSize: string }
  ) => void;
  onSignOut: () => void;
}

export function HomeScreen({
  studentId,
  role,
  schedulesByGroup: externalSchedulesByGroup,
  onUpdateSchedulesByGroup: externalSetSchedulesByGroup,
  courseExtrasByCode,
  outlookMessages: externalOutlookMessages,
  onMarkMailRead: externalMarkMailRead,
  onMarkAllMailRead: externalMarkAllMailRead,
  gpaCourses: externalGpaCourses,
  assignments: externalAssignments,
  onSubmitAssignment: externalSubmitAssignment,
  onSignOut,
}: HomeScreenProps) {
  const { isDark } = useTheme();
  const [activeView, setActiveView] = useState<AppView>('home');
  const [visitedViews, setVisitedViews] = useState<Record<string, boolean>>({});
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>(() => {
    const matched = findFacultyStudentByUniversityId(studentId);
    if (matched) {
      return {
        name: matched.name,
        group: matched.group,
        email: matched.email,
        phone: '+20 100 458 2910',
        avatarUrl: DEFAULT_AVATAR_URL,
      };
    }
    return {
      name: 'Shady Walid Taha Ahmed',
      group: 'C2',
      email: 'shady.walid.477@gmail.com',
      phone: '+20 100 458 2910',
      avatarUrl: DEFAULT_AVATAR_URL,
    };
  });

  const activeGroup: FacultyGroupCode = isFacultyGroupCode(profile.group)
    ? profile.group
    : 'C2';

  const [localOutlookMessages, setLocalOutlookMessages] = useState<OutlookMessage[]>(
    INITIAL_OUTLOOK_MESSAGES
  );
  const outlookMessages = externalOutlookMessages ?? localOutlookMessages;

  const [localSchedulesByGroup, setLocalSchedulesByGroup] = useState<
    Record<FacultyGroupCode, ScheduleSession[]>
  >(() => ({ ...GROUP_SCHEDULES }));
  const schedulesByGroup = externalSchedulesByGroup ?? localSchedulesByGroup;
  const setSchedulesByGroup = externalSetSchedulesByGroup ?? setLocalSchedulesByGroup;
  const scheduleSessions = schedulesByGroup[activeGroup];

  const [localAssignments, setLocalAssignments] = useState<AssignmentItem[]>(INITIAL_ASSIGNMENTS);
  const assignments = externalAssignments ?? localAssignments;
  const [lectureCourseFilter, setLectureCourseFilter] = useState<string | undefined>(undefined);
  const [padelReservations, setPadelReservations] = useState<Record<string, PadelReservation>>(
    INITIAL_PADEL_RESERVATIONS
  );
  const [activePadelKey, setActivePadelKey] = useState<string | null>(null);
  const gpaCourses = externalGpaCourses ?? INITIAL_GPA_COURSES;

  // Background idle prefetch for the most frequently opened student tabs
  useEffect(() => {
    return scheduleIdleTask(
      () => {
        prefetchSafely(loadScheduleView);
        prefetchSafely(loadLecturesView);
        prefetchSafely(loadCafeteriaView);
        prefetchSafely(loadMoreView);
      },
      { timeout: 1500, fallbackDelay: 450 }
    );
  }, []);

  const clock = useLiveClock();

  const unreadCount = useMemo(
    () => outlookMessages.filter((m) => m.unread).length,
    [outlookMessages]
  );

  const nextLectureInfo = useMemo(
    () => getNextUpcomingLecture(scheduleSessions, clock.now),
    [scheduleSessions, clock.now]
  );
  const nextLecture = nextLectureInfo?.session ?? scheduleSessions[0];

  const gpaStats = useMemo(() => computeSemesterStats(gpaCourses), [gpaCourses]);

  const handleUpdateProfile = useCallback((next: Partial<StudentProfile>) => {
    setProfile((prev) => ({ ...prev, ...next }));
  }, []);

  const handleChangeGroup = useCallback((nextGroup: FacultyGroupCode) => {
    setProfile((prev) => ({ ...prev, group: nextGroup }));
  }, []);

  const handleToggleAttendance = useCallback(
    (sessionId: string, nextStatus?: SessionAttendanceStatus) => {
      setSchedulesByGroup((prev) => ({
        ...prev,
        [activeGroup]: prev[activeGroup].map((s) => {
          if (s.id !== sessionId) return s;
          const resolvedStatus: SessionAttendanceStatus =
            nextStatus ?? (s.attendanceStatus === 'attended' ? 'absent' : 'attended');
          return {
            ...s,
            attendanceStatus: resolvedStatus,
            attended: resolvedStatus === 'attended',
          };
        }),
      }));
    },
    [activeGroup]
  );

  const handleMarkAttendance = useCallback(
    (sessionId: string) => {
      setSchedulesByGroup((prev) => ({
        ...prev,
        [activeGroup]: prev[activeGroup].map((s) =>
          s.id === sessionId ? { ...s, attended: true, attendanceStatus: 'attended' } : s
        ),
      }));
    },
    [activeGroup]
  );

  const handleSubmitAssignment = useCallback(
    (id: string, fileInfo: { fileName: string; fileSize: string }) => {
      if (externalSubmitAssignment) {
        externalSubmitAssignment(id, fileInfo);
        return;
      }
      setLocalAssignments((prev) =>
        prev.map((a) =>
          a.id === id
            ? {
                ...a,
                status: 'Submitted',
                dueDate: formatLiveSubmissionStamp(),
                submittedFileName: fileInfo.fileName,
                submittedFileSize: fileInfo.fileSize,
              }
            : a
        )
      );
    },
    [externalSubmitAssignment]
  );

  const navigateTo = useCallback((view: AppView) => {
    setShowProfileMenu(false);
    if (view !== 'lectures') {
      setLectureCourseFilter(undefined);
    }
    setVisitedViews((prev) => (prev[view] ? prev : { ...prev, [view]: true }));
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, []);

  const goHome = useCallback(() => navigateTo('home'), [navigateTo]);
  const goMore = useCallback(() => navigateTo('more'), [navigateTo]);

  const openNotifications = useCallback(() => {
    setShowProfileMenu(false);
    setActiveView('notifications');
  }, []);

  const handleOpenLecturePdf = useCallback((courseCode: string) => {
    setLectureCourseFilter(courseCode);
    setVisitedViews((prev) => (prev.lectures ? prev : { ...prev, lectures: true }));
    setActiveView('lectures');
  }, []);

  const handleToggleProfileMenu = useCallback(() => {
    setShowProfileMenu((prev) => !prev);
  }, []);

  const handleSignOutFromMenu = useCallback(() => {
    setShowProfileMenu(false);
    onSignOut();
  }, [onSignOut]);

  const handleMarkMailRead = useCallback(
    (id: string) => {
      if (externalMarkMailRead) {
        externalMarkMailRead(id);
        return;
      }
      setLocalOutlookMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
      );
    },
    [externalMarkMailRead]
  );

  const handleMarkAllMailRead = useCallback(() => {
    if (externalMarkAllMailRead) {
      externalMarkAllMailRead();
      return;
    }
    setLocalOutlookMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
  }, [externalMarkAllMailRead]);

  return (
    <div
      className={`relative flex flex-col w-full ${
        activeView === 'home' ? 'h-screen h-dvh overflow-hidden' : 'min-h-screen min-h-dvh'
      } select-none`}
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Home Screen Shell (kept mounted for instant return without re-layout) */}
      <div
        className={
          activeView === 'home'
            ? 'uec-page-back flex flex-col w-full h-full overflow-hidden'
            : 'hidden'
        }
      >
        <HomeHeader
          isDark={isDark}
          studentId={studentId}
          role={role}
          profile={profile}
          unreadCount={unreadCount}
          showProfileMenu={showProfileMenu}
          onToggleProfileMenu={handleToggleProfileMenu}
          onNavigate={navigateTo}
          onOpenNotifications={openNotifications}
          onSignOut={handleSignOutFromMenu}
        />

        <HomeDashboard
          isDark={isDark}
          nextLecture={nextLecture}
          nextLectureBadge={nextLectureInfo?.dayBadge}
          isLectureLive={Boolean(nextLectureInfo?.isLive)}
          gpaValue={gpaStats.gpa}
          onNavigate={navigateTo}
          onOpenLecturePdf={handleOpenLecturePdf}
        />
      </div>

      {/* Lazy-Loaded Feature Sub-Views */}
      <AppErrorBoundary onReset={goHome}>
        <Suspense fallback={<ViewFallback />}>
        {activeView === 'schedule' && (
          <div className="uec-page-soft w-full">
            <ScheduleView
              groupCode={activeGroup}
              onChangeGroup={handleChangeGroup}
              sessions={scheduleSessions}
              onToggleAttendance={handleToggleAttendance}
              onBack={goHome}
            />
          </div>
        )}

        {(activeView === 'cafeteria' || visitedViews.cafeteria) && (
          <div className={activeView === 'cafeteria' ? 'uec-page-forward w-full' : 'hidden'}>
            <CafeteriaView
              studentId={studentId}
              defaultPhone={profile.phone}
              onBack={goHome}
            />
          </div>
        )}

        {(activeView === 'lectures' || visitedViews.lectures) && (
          <div className={activeView === 'lectures' ? 'uec-page-forward w-full' : 'hidden'}>
            <LecturesView
              initialCourseCode={lectureCourseFilter}
              assignments={assignments}
              gpaCourses={gpaCourses}
              courseExtrasByCode={courseExtrasByCode}
              onSubmitAssignment={handleSubmitAssignment}
              onBack={goHome}
            />
          </div>
        )}

        {activeView === 'assignments' && (
          <div className="uec-page-forward w-full">
            <AssignmentsView
              assignments={assignments}
              onSubmitAssignment={handleSubmitAssignment}
              onBack={goHome}
            />
          </div>
        )}

        {activeView === 'padel' && (
          <div className="uec-page-forward w-full">
            <PadelBookingView
              studentId={studentId}
              reservations={padelReservations}
              activeBookingKey={activePadelKey}
              onChangeReservations={setPadelReservations}
              onChangeActiveBookingKey={setActivePadelKey}
              onBack={goHome}
            />
          </div>
        )}

        {(activeView === 'campus-life' || visitedViews['campus-life']) && (
          <div className={activeView === 'campus-life' ? 'uec-page-forward w-full' : 'hidden'}>
            <CampusLifeView onBack={goHome} />
          </div>
        )}

        {activeView === 'gpa' && (
          <div className="uec-page-forward w-full">
            <GpaCalculatorView courses={gpaCourses} onBack={goHome} />
          </div>
        )}

        {activeView === 'qr' && (
          <div className="uec-page-soft w-full">
            <QrScannerView
              studentId={studentId}
              studentName={profile.name}
              studentGroup={profile.group}
              sessions={scheduleSessions}
              onMarkAttendance={handleMarkAttendance}
              onBack={goHome}
            />
          </div>
        )}

        {activeView === 'map' && (
          <div className="uec-page-soft w-full">
            <CampusMapView onBack={goHome} />
          </div>
        )}

        {activeView === 'more' && (
          <div className="uec-page-soft w-full">
            <MoreView
              studentId={studentId}
              role={role}
              studentName={profile.name}
              studentGroup={profile.group}
              avatarUrl={profile.avatarUrl}
              onOpenNotifications={openNotifications}
              onNavigateTab={navigateTo}
              onBack={goHome}
              onSignOut={onSignOut}
            />
          </div>
        )}

        {activeView === 'profile' && (
          <div className="uec-page-forward w-full">
            <ProfileView
              studentId={studentId}
              role={role}
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onBack={goMore}
            />
          </div>
        )}

        {activeView === 'notifications' && (
          <div className="uec-page-forward w-full">
            <OutlookNotificationsView
              studentEmail={profile.email}
              messages={outlookMessages}
              onMarkRead={handleMarkMailRead}
              onMarkAllRead={handleMarkAllMailRead}
              onBack={goHome}
            />
          </div>
        )}
      </Suspense>
      </AppErrorBoundary>

      <BottomNavBar activeView={activeView} isDark={isDark} onNavigate={navigateTo} />
    </div>
  );
}
