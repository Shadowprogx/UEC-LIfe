import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  Mail,
  Paperclip,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  AssignmentItem,
  CourseExtras,
  OutlookMessage,
} from '../../../data/campusData';
import {
  CURRENT_SEMESTER_WEEK,
  getCourseSessions,
} from '../../../data/courseSessionsData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  FacultyStudent,
  isPrimaryStudentId,
} from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import {
  CourseScoreBreakdown,
  GRADE_POINTS,
  GpaCourseRow,
  computeTotalScore,
  scoreToLetterGrade,
} from '../../../data/gpaData';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';

type AttendanceMark = 'present' | 'late' | 'absent';
type StudentProfileTab = 'grades' | 'tasks' | 'attendance';

interface StudentAssignmentRecord {
  id: string;
  title: string;
  courseCode: string;
  dueDate: string;
  description: string;
  status: 'Submitted' | 'Pending';
  submittedFileName?: string;
  submittedFileSize?: string;
  submittedAt?: string;
  score?: string;
  feedback?: string;
  isLivePrimary?: boolean;
}

interface ExcuseAttachment {
  id: string;
  name: string;
  size: string;
  isImage: boolean;
  isPdf: boolean;
  objectUrl: string;
}

interface StudentExcuseRecord {
  id: string;
  sessionLabel: string;
  note: string;
  attachments: ExcuseAttachment[];
  createdAt: string;
}

interface TaStudentsViewProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  courseExtras?: CourseExtras;
  studentGpaCourses: GpaCourseRow[];
  studentAssignments: AssignmentItem[];
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  studentTaskGrades?: Record<string, { score?: string; feedback?: string }>;
  onSaveStudentTaskGrade?: (
    studentId: string,
    assignmentId: string,
    score: string,
    feedback: string
  ) => void;
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
  resetToGroupPickerToken?: number;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

function getStudentNumericSeed(student: FacultyStudent): number {
  return Number(student.id.replace(/\D/g, '')) || Number(student.universityId.slice(-3)) || 7;
}

function buildDefaultScoresForStudent(
  student: FacultyStudent,
  primaryCourseRow?: GpaCourseRow
): CourseScoreBreakdown {
  if (isPrimaryStudentId(student.universityId) && primaryCourseRow) {
    return { ...primaryCourseRow.scores };
  }
  const seed = getStudentNumericSeed(student);
  return {
    quiz: Math.min(10, 6 + (seed % 5)),
    attendance: Math.min(10, 7 + (seed % 4)),
    midterm: Math.min(20, 13 + (seed % 7)),
    cw: Math.min(10, 7 + ((seed + 2) % 4)),
    hw: Math.min(10, 6 + ((seed + 1) % 5)),
    finalExam: Math.min(40, 27 + ((seed * 3) % 13)),
    bonus: seed % 4 === 0 ? 1 : seed % 7 === 0 ? 1.5 : 0,
  };
}

function buildDefaultAttendanceForStudent(
  student: FacultyStudent,
  kind: 'Lecture' | 'Section',
  sessionNumber: number
): AttendanceMark {
  const num = getStudentNumericSeed(student);
  if (isPrimaryStudentId(student.universityId)) {
    if (kind === 'Section' && sessionNumber === 4) return 'absent';
    if (kind === 'Lecture' && sessionNumber === 3) return 'late';
    return 'present';
  }
  const factor = kind === 'Lecture' ? 5 : 3;
  const seed = (num + sessionNumber * factor) % 9;
  if (seed === 0) return 'absent';
  if (seed === 4) return 'late';
  return 'present';
}

function buildStudentAssignments(
  student: FacultyStudent,
  courseCode: string,
  allAssignments: AssignmentItem[],
  localOverrides: Record<string, { score?: string; feedback?: string }>
): StudentAssignmentRecord[] {
  const groupMatches = (a: AssignmentItem) =>
    !a.targetGroups || a.targetGroups.length === 0 || a.targetGroups.includes(student.group);
  const courseTasks = allAssignments.filter((a) => a.courseCode === courseCode && groupMatches(a));
  const sourceTasks =
    courseTasks.length > 0 ? courseTasks : allAssignments.filter(groupMatches).slice(0, 4);
  const isPrimary = isPrimaryStudentId(student.universityId);
  const seed = getStudentNumericSeed(student);
  const shortFirstName = student.name.split(' ')[0] || 'Student';

  return sourceTasks.map((task, idx) => {
    const overrideKey = `${student.id}-${task.id}`;
    const override = localOverrides[overrideKey];

    if (isPrimary) {
      return {
        id: task.id,
        title: task.title,
        courseCode: task.courseCode,
        dueDate: task.dueDate,
        description: task.description,
        status: task.status,
        submittedFileName:
          task.submittedFileName ??
          (task.status === 'Submitted'
            ? `${task.courseCode}_Task${idx + 1}_${shortFirstName}_${student.universityId}.pdf`
            : undefined),
        submittedFileSize:
          task.submittedFileSize ?? (task.status === 'Submitted' ? '1.4 MB' : undefined),
        submittedAt: task.status === 'Submitted' ? 'Submitted on time' : undefined,
        score: override?.score ?? task.score,
        feedback: override?.feedback ?? task.feedback,
        isLivePrimary: true,
      };
    }

    const submitted = (seed + idx) % 3 !== 0;
    const isGraded = submitted && idx === 0;
    const defaultScore = isGraded ? `${Math.min(10, 7 + ((seed + idx) % 4))}/10` : undefined;
    const score = override?.score ?? defaultScore;

    return {
      id: task.id,
      title: task.title,
      courseCode: task.courseCode,
      dueDate: task.dueDate,
      description: task.description,
      status: submitted ? 'Submitted' : 'Pending',
      submittedFileName: submitted
        ? `${task.courseCode}_Task${idx + 1}_${shortFirstName}_${student.universityId}.pdf`
        : undefined,
      submittedFileSize: submitted
        ? `${(0.9 + ((seed + idx) % 14) * 0.15).toFixed(1)} MB`
        : undefined,
      submittedAt: submitted
        ? idx % 2 === 0
          ? 'Submitted 1 day early'
          : 'Submitted on time'
        : undefined,
      score,
      feedback:
        override?.feedback ??
        (isGraded ? 'Clear structure and solid solution steps.' : undefined),
      isLivePrimary: false,
    };
  });
}

function formatFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export const TaStudentsView = memo(function TaStudentsView({
  member,
  selectedGroup,
  onSelectGroup,
  courseExtras,
  studentGpaCourses,
  studentAssignments,
  onGradeAssignment,
  studentTaskGrades,
  onSaveStudentTaskGrade,
  onSendStudentMessage,
  resetToGroupPickerToken,
  registerBackHandler,
}: TaStudentsViewProps) {
  const availableGroups: FacultyGroupCode[] = useMemo(
    () => (member.assignedGroups?.length ? member.assignedGroups : FACULTY_GROUPS.slice(0, 3)),
    [member.assignedGroups]
  );

  // 3-step drill-down: 3 Square Group Cards -> Group Students List -> Organized Student Profile
  const [groupChosen, setGroupChosen] = useState<boolean>(false);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StudentProfileTab>('grades');
  const [attendanceKind, setAttendanceKind] = useState<'Lecture' | 'Section'>('Section');

  const prevResetTokenRef = useRef<number | undefined>(resetToGroupPickerToken);
  const prevCourseCodeRef = useRef<string>(member.courseCode);

  // Search inside group student list
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 140);

  // Persisted assignment grades across students (merged with shared portal state)
  const [localAssignmentGradeOverrides, setLocalAssignmentGradeOverrides] = useState<
    Record<string, { score?: string; feedback?: string }>
  >({});
  const assignmentGradeOverrides = useMemo(
    () => ({ ...(studentTaskGrades ?? {}), ...localAssignmentGradeOverrides }),
    [studentTaskGrades, localAssignmentGradeOverrides]
  );
  const [taskDraftInputs, setTaskDraftInputs] = useState<
    Record<string, { score: string; feedback: string }>
  >({});

  // Excuses per `${courseCode}-${studentId}`
  const [excusesByStudent, setExcusesByStudent] = useState<Record<string, StudentExcuseRecord[]>>(
    {}
  );
  const [excuseSessionLabel, setExcuseSessionLabel] = useState('General Absence Excuse');
  const [excuseNote, setExcuseNote] = useState('');
  const [excuseDraftFiles, setExcuseDraftFiles] = useState<ExcuseAttachment[]>([]);

  // In-app file / photo preview modal
  const [previewFile, setPreviewFile] = useState<{
    subtitle: string;
    title: string;
    fileName: string;
    fileSize: string;
    meta?: string;
    description?: string;
    objectUrl?: string;
    isImage?: boolean;
    isPdf?: boolean;
  } | null>(null);

  // Quick email composer
  const [showMessageBox, setShowMessageBox] = useState(false);
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');

  // Toast banner
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Reset to 3 square group cards when Students tab is explicitly re-tapped
  useEffect(() => {
    if (prevResetTokenRef.current === resetToGroupPickerToken) return;
    prevResetTokenRef.current = resetToGroupPickerToken;
    if (!resetToGroupPickerToken) return;
    setGroupChosen(false);
    setActiveStudentId(null);
    setSearchQuery('');
    setShowMessageBox(false);
  }, [resetToGroupPickerToken]);

  // Register step-by-step back navigation for the single top header Back arrow
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (previewFile) {
        setPreviewFile(null);
        return true;
      }
      if (activeStudentId !== null) {
        setActiveStudentId(null);
        return true;
      }
      if (groupChosen) {
        setGroupChosen(false);
        setSearchQuery('');
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, previewFile, activeStudentId, groupChosen]);

  // Reset when TA switches course
  useEffect(() => {
    if (prevCourseCodeRef.current === member.courseCode) return;
    prevCourseCodeRef.current = member.courseCode;
    setGroupChosen(false);
    setActiveStudentId(null);
    setSearchQuery('');
  }, [member.courseCode]);

  const primaryCourseRow = useMemo(
    () => studentGpaCourses.find((c) => c.code === member.courseCode),
    [studentGpaCourses, member.courseCode]
  );

  const lectureSlots = useMemo(
    () => getCourseSessions(member.courseCode, 'Lecture'),
    [member.courseCode]
  );
  const sectionSlots = useMemo(
    () => getCourseSessions(member.courseCode, 'Section'),
    [member.courseCode]
  );

  const groupStudents = useMemo(
    () => FACULTY_STUDENTS_BY_GROUP[selectedGroup] ?? [],
    [selectedGroup]
  );

  const filteredGroupStudents = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return groupStudents;
    return groupStudents.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.universityId.toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q) ||
        (isPrimaryStudentId(st.universityId) && ('shady waleed'.includes(q) || q === '477'))
    );
  }, [groupStudents, debouncedSearch]);

  const activeStudent = useMemo(
    () =>
      activeStudentId ? groupStudents.find((st) => st.id === activeStudentId) ?? null : null,
    [groupStudents, activeStudentId]
  );

  const getStudentScores = useCallback(
    (student: FacultyStudent): { scores: CourseScoreBreakdown } => {
      return { scores: buildDefaultScoresForStudent(student, primaryCourseRow) };
    },
    [primaryCourseRow]
  );

  const getStudentAttendanceSummary = useCallback(
    (student: FacultyStudent) => {
      let lecturesAttended = 0;
      let lecturesHeld = 0;
      let sectionsAttended = 0;
      let sectionsHeld = 0;
      const absentSessions: string[] = [];

      for (const slot of lectureSlots) {
        if (slot.defaultStatus === 'upcoming') continue;
        lecturesHeld += 1;
        const mark = buildDefaultAttendanceForStudent(student, 'Lecture', slot.number);
        if (mark === 'present' || mark === 'late') lecturesAttended += 1;
        else absentSessions.push(`Lecture ${slot.number} · ${slot.title}`);
      }

      for (const slot of sectionSlots) {
        if (slot.defaultStatus === 'upcoming') continue;
        sectionsHeld += 1;
        const mark = buildDefaultAttendanceForStudent(student, 'Section', slot.number);
        if (mark === 'present' || mark === 'late') sectionsAttended += 1;
        else absentSessions.push(`Section ${slot.number} · ${slot.title}`);
      }

      const totalHeld = lecturesHeld + sectionsHeld;
      const totalAttended = lecturesAttended + sectionsAttended;
      const pct = totalHeld > 0 ? Math.round((totalAttended / totalHeld) * 100) : 100;

      return {
        lecturesAttended,
        lecturesHeld,
        sectionsAttended,
        sectionsHeld,
        totalAttended,
        totalHeld,
        pct,
        absentSessions,
      };
    },
    [lectureSlots, sectionSlots]
  );

  const handleOpenStudent = (student: FacultyStudent) => {
    const attSummary = getStudentAttendanceSummary(student);
    setActiveStudentId(student.id);
    setActiveTab('grades');
    setAttendanceKind('Section');
    setShowMessageBox(false);
    setMsgSubject('');
    setMsgBody('');
    setExcuseSessionLabel(attSummary.absentSessions[0] ?? 'General Absence Excuse');
    setExcuseNote('');
    setExcuseDraftFiles([]);
  };

  // =========================================================================
  // STEP 3: ORGANIZED STUDENT PROFILE (3 Clean Tabs: Quizzes | Assignments | Attendance + Excuse)
  // =========================================================================
  if (activeStudent !== null) {
    const isPrimary = isPrimaryStudentId(activeStudent.universityId);
    const currentScores = getStudentScores(activeStudent).scores;
    const totalScore = computeTotalScore(currentScores);
    const letterGrade = scoreToLetterGrade(totalScore);
    const courseGpaPoints = GRADE_POINTS[letterGrade];

    const attendanceSummary = getStudentAttendanceSummary(activeStudent);
    const tasks = buildStudentAssignments(
      activeStudent,
      member.courseCode,
      studentAssignments,
      assignmentGradeOverrides
    );
    const submittedTasks = tasks.filter((t) => t.status === 'Submitted');
    const notSubmittedTasks = tasks.filter((t) => t.status === 'Pending');

    const studentSeed = getStudentNumericSeed(activeStudent);
    const courseQuizzes = courseExtras?.quizzes ?? [];

    // Resolve each quiz into Attended (with score), Missed (did not attend), or Upcoming
    const quizStatuses = courseQuizzes.map((qz, idx) => {
      const slotNum = qz.sessionNumber ?? (idx === 0 ? 4 : idx === 1 ? 8 : CURRENT_SEMESTER_WEEK);
      const isHeld = qz.status === 'Completed' || slotNum <= CURRENT_SEMESTER_WEEK;

      if (!isHeld) {
        return { quiz: qz, state: 'upcoming' as const, score: null };
      }

      // Determine if student missed this quiz (aligned with their attendance on that session)
      const sessionMark = buildDefaultAttendanceForStudent(activeStudent, 'Section', slotNum);
      const missedQuiz = isPrimary
        ? sessionMark === 'absent' && qz.score === undefined
        : sessionMark === 'absent' || (studentSeed + idx) % 5 === 0;

      if (missedQuiz) {
        return { quiz: qz, state: 'missed' as const, score: null };
      }

      const scoreVal =
        isPrimary && qz.score !== undefined
          ? qz.score
          : Math.min(qz.maxScore, Math.max(5, qz.maxScore - 3 + ((studentSeed + idx) % 4)));

      return { quiz: qz, state: 'attended' as const, score: scoreVal };
    });

    const attendedQuizzes = quizStatuses.filter((q) => q.state === 'attended');
    const missedQuizzes = quizStatuses.filter((q) => q.state === 'missed');
    const upcomingQuizzes = quizStatuses.filter((q) => q.state === 'upcoming');

    const excuseKey = `${member.courseCode}-${activeStudent.id}`;
    const studentExcuses = excusesByStudent[excuseKey] ?? [];

    const getTaskDraft = (task: StudentAssignmentRecord) => {
      const key = `${activeStudent.id}-${task.id}`;
      if (taskDraftInputs[key]) return taskDraftInputs[key];
      return {
        score: task.score ?? '',
        feedback: task.feedback ?? '',
      };
    };

    const updateTaskDraft = (
      task: StudentAssignmentRecord,
      patch: Partial<{ score: string; feedback: string }>
    ) => {
      const key = `${activeStudent.id}-${task.id}`;
      const existing = getTaskDraft(task);
      setTaskDraftInputs((prev) => ({
        ...prev,
        [key]: { ...existing, ...patch },
      }));
    };

    const handleSaveTaskGrade = (task: StudentAssignmentRecord) => {
      const draft = getTaskDraft(task);
      const scoreText = draft.score.trim();
      if (!scoreText) {
        showToast('Enter a grade first before saving');
        return;
      }
      const overrideKey = `${activeStudent.id}-${task.id}`;
      const feedbackText = draft.feedback.trim() || 'Graded by TA.';
      setLocalAssignmentGradeOverrides((prev) => ({
        ...prev,
        [overrideKey]: {
          score: scoreText,
          feedback: feedbackText,
        },
      }));
      if (onSaveStudentTaskGrade) {
        onSaveStudentTaskGrade(activeStudent.id, task.id, scoreText, feedbackText);
      }
      if (task.isLivePrimary) {
        onGradeAssignment(task.id, scoreText, feedbackText);
      }
      showToast(`Saved grade (${scoreText}) for "${task.title}"`);
    };

    const handlePickExcuseFiles = (files: FileList) => {
      const added: ExcuseAttachment[] = Array.from(files).map((file, idx) => {
        const lower = file.name.toLowerCase();
        const isImage =
          file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic)$/i.test(lower);
        const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
        return {
          id: `exc-file-${Date.now()}-${idx}`,
          name: file.name,
          size: formatFileSize(file.size),
          isImage,
          isPdf,
          objectUrl: URL.createObjectURL(file),
        };
      });
      setExcuseDraftFiles((prev) => [...prev, ...added]);
    };

    const handleRemoveDraftExcuseFile = (fileId: string) => {
      setExcuseDraftFiles((prev) => {
        const target = prev.find((f) => f.id === fileId);
        if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
        return prev.filter((f) => f.id !== fileId);
      });
    };

    const handleSaveExcuse = (e: React.FormEvent) => {
      e.preventDefault();
      if (!excuseNote.trim() && excuseDraftFiles.length === 0) {
        showToast('Write an excuse note or attach a file/photo first');
        return;
      }

      const newExcuse: StudentExcuseRecord = {
        id: `exc-${Date.now()}`,
        sessionLabel: excuseSessionLabel || 'General Absence Excuse',
        note: excuseNote.trim(),
        attachments: [...excuseDraftFiles],
        createdAt: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setExcusesByStudent((prev) => ({
        ...prev,
        [excuseKey]: [newExcuse, ...(prev[excuseKey] ?? [])],
      }));
      setExcuseNote('');
      setExcuseDraftFiles([]);
      showToast(`Saved excuse for ${activeStudent.name}`);
    };

    const handleDeleteExcuse = (excuse: StudentExcuseRecord) => {
      excuse.attachments.forEach((att) => URL.revokeObjectURL(att.objectUrl));
      setExcusesByStudent((prev) => ({
        ...prev,
        [excuseKey]: (prev[excuseKey] ?? []).filter((item) => item.id !== excuse.id),
      }));
      showToast('Excuse removed');
    };

    const handleSendQuickMessage = (e: React.FormEvent) => {
      e.preventDefault();
      if (!msgBody.trim()) return;
      onSendStudentMessage({
        sender: member.name,
        senderEmail: member.email,
        subject: msgSubject.trim() || `${member.courseCode} — Follow-up for ${activeStudent.name}`,
        preview: msgBody.trim().slice(0, 90),
        body: msgBody.trim(),
        category: 'Academic',
      });
      setMsgSubject('');
      setMsgBody('');
      setShowMessageBox(false);
      showToast(`Message sent to ${activeStudent.name}`);
    };

    const activeAttendanceSlots = attendanceKind === 'Lecture' ? lectureSlots : sectionSlots;

    return (
      <div className="space-y-4 pb-6">
        {toast && (
          <div
            role="status"
            className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-sans font-semibold"
            style={{
              backgroundColor: 'var(--status-bg)',
              border: '1px solid var(--status-border)',
              color: 'var(--status-text)',
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Compact Student Identity + Key Metrics Header */}
        <section
          className="rounded-[20px] p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1.5px solid var(--border-tan)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-[13px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-tan)',
                  color: 'var(--text-accent)',
                }}
              >
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15.5px] font-serif font-bold text-[var(--text-primary)] leading-snug">
                  {activeStudent.name}
                </h2>
                <p className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums mt-0.5">
                  ID {activeStudent.universityId} · Group {activeStudent.group}
                </p>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate mt-0.5">
                  {activeStudent.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMessageBox((prev) => !prev)}
              aria-label={`Message ${activeStudent.name}`}
              className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: showMessageBox ? 'var(--btn-primary-bg)' : 'var(--bg-subcard)',
                color: showMessageBox ? 'var(--btn-primary-text)' : 'var(--text-accent)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Mail className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Total
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                {totalScore}
              </p>
              <p className="text-[10px] font-sans font-bold text-[var(--text-accent)]">
                {letterGrade} ({courseGpaPoints.toFixed(1)})
              </p>
            </div>

            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Quizzes
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                {attendedQuizzes.length}/{attendedQuizzes.length + missedQuizzes.length}
              </p>
              <p
                className="text-[10px] font-sans font-semibold tabular-nums"
                style={{
                  color:
                    missedQuizzes.length > 0
                      ? 'var(--status-danger-text)'
                      : 'var(--status-text)',
                }}
              >
                {missedQuizzes.length > 0 ? `${missedQuizzes.length} Missed` : 'All Taken'}
              </p>
            </div>

            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Tasks
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                {submittedTasks.length}/{tasks.length}
              </p>
              <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                {notSubmittedTasks.length} Left
              </p>
            </div>

            <div
              className="rounded-[11px] p-2 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[9.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Attend.
              </p>
              <p className="text-[14.5px] font-sans font-extrabold text-[var(--status-text)] tabular-nums mt-0.5">
                {attendanceSummary.pct}%
              </p>
              <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                {attendanceSummary.totalAttended}/{attendanceSummary.totalHeld}
              </p>
            </div>
          </div>

          {showMessageBox && (
            <form
              onSubmit={handleSendQuickMessage}
              className="rounded-[14px] p-3 space-y-2 border-t"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                borderColor: 'var(--border-color)',
              }}
            >
              <p className="text-[11px] font-sans font-bold text-[var(--text-primary)]">
                Message {activeStudent.name}
              </p>
              <input
                type="text"
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                placeholder="Subject (optional)..."
                className="w-full h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <textarea
                rows={2}
                required
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Write a message..."
                className="w-full rounded-[10px] px-3 py-2 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <button
                type="submit"
                className="w-full h-9 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <Send className="w-3.5 h-3.5" />
                Send Message
              </button>
            </form>
          )}
        </section>

        {/* Organized 3-Tab Switcher (No "All" Tab) */}
        <div
          className="p-1 rounded-[14px] grid grid-cols-3 gap-1"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          {(
            [
              { id: 'grades', label: 'Quizzes' },
              { id: 'tasks', label: `Assignments (${tasks.length})` },
              { id: 'attendance', label: 'Attendance' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="py-2 px-1.5 rounded-[10px] text-[11px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap truncate"
                style={{
                  backgroundColor: active ? 'var(--pill-active-bg)' : 'transparent',
                  color: active ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* =============================================================== */}
        {/* TAB 1: QUIZZES (ATTENDED & MISSED) + COURSE GRADES & BONUS      */}
        {/* =============================================================== */}
        {activeTab === 'grades' && (
          <div className="space-y-3.5">
            {/* Quizzes Breakdown: Attended vs Missed */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileQuestion className="w-4 h-4 text-[var(--text-accent)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Quizzes Record
                  </h3>
                </div>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
                  {attendedQuizzes.length} Taken · {missedQuizzes.length} Missed
                </span>
              </div>

              {courseQuizzes.length === 0 ? (
                <p className="text-[12px] font-sans text-[var(--text-secondary)] text-center py-2">
                  No quizzes recorded yet
                </p>
              ) : (
                <div className="space-y-3">
                  {/* Missed Quizzes Highlight */}
                  {missedQuizzes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--status-danger-text)] flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Missed Quizzes ({missedQuizzes.length})
                      </p>
                      {missedQuizzes.map(({ quiz }) => (
                        <div
                          key={quiz.id}
                          className="rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-2"
                          style={{
                            backgroundColor: 'var(--status-danger-bg)',
                            border: '1px solid var(--status-danger-border)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {quiz.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                              {quiz.date} · {quiz.topic}
                            </p>
                          </div>
                          <span className="text-[11px] font-sans font-extrabold text-[var(--status-danger-text)] shrink-0">
                            Absent · 0/{quiz.maxScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Attended Quizzes */}
                  {attendedQuizzes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--status-text)] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Attended Quizzes ({attendedQuizzes.length})
                      </p>
                      {attendedQuizzes.map(({ quiz, score }) => (
                        <div
                          key={quiz.id}
                          className="rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-2"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {quiz.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                              {quiz.date} · {quiz.duration}
                            </p>
                          </div>
                          <span className="text-[13px] font-sans font-extrabold text-[var(--status-text)] tabular-nums shrink-0">
                            {score}/{quiz.maxScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Upcoming Quizzes */}
                  {upcomingQuizzes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Upcoming ({upcomingQuizzes.length})
                      </p>
                      {upcomingQuizzes.map(({ quiz }) => (
                        <div
                          key={quiz.id}
                          className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {quiz.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate">
                              {quiz.date} · Max /{quiz.maxScore}
                            </p>
                          </div>
                          <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] shrink-0">
                            Upcoming
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: ASSIGNMENTS (SUBMITTED + FILE + GRADE/SAVE | NOT DONE)   */}
        {/* =============================================================== */}
        {activeTab === 'tasks' && (
          <div className="space-y-3.5">
            {/* Group 1: Submitted Assignments */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[var(--status-text)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Submitted ({submittedTasks.length})
                  </h3>
                </div>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                  Open file &amp; enter grade
                </span>
              </div>

              {submittedTasks.length === 0 ? (
                <p className="text-[12px] font-sans text-[var(--text-secondary)] text-center py-3">
                  No assignments submitted yet
                </p>
              ) : (
                <div className="space-y-3">
                  {submittedTasks.map((task) => {
                    const draft = getTaskDraft(task);
                    return (
                      <div
                        key={task.id}
                        className="rounded-[14px] p-3 space-y-2.5"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-tan)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                              {task.title}
                            </p>
                            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] mt-0.5 tabular-nums">
                              Due {task.dueDate} · {task.submittedAt ?? 'Submitted'}
                            </p>
                          </div>
                          {task.score && (
                            <span className="text-[11.5px] font-sans font-extrabold text-[var(--status-text)] tabular-nums shrink-0">
                              {task.score}
                            </span>
                          )}
                        </div>

                        {/* Uploaded File Card + Open Button */}
                        {task.submittedFileName && (
                          <div
                            className="rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[11.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                                  {task.submittedFileName}
                                </p>
                                {task.submittedFileSize && (
                                  <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                                    {task.submittedFileSize}
                                  </p>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setPreviewFile({
                                  subtitle: `${activeStudent.name} · Uploaded Assignment`,
                                  title: task.title,
                                  fileName: task.submittedFileName!,
                                  fileSize: task.submittedFileSize ?? '1.2 MB',
                                  meta: task.submittedAt ?? 'Submitted',
                                  description: task.description,
                                })
                              }
                              className="h-8 px-3 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer shrink-0"
                              style={{
                                backgroundColor: 'var(--bg-subcard)',
                                color: 'var(--text-primary)',
                                border: '1px solid var(--border-tan)',
                              }}
                            >
                              Open
                            </button>
                          </div>
                        )}

                        {/* Direct Grade Input + Feedback + Save */}
                        <div className="space-y-2 pt-0.5">
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={draft.score}
                              onChange={(e) => updateTaskDraft(task, { score: e.target.value })}
                              placeholder="Grade (e.g. 9/10)"
                              aria-label={`Grade for ${task.title}`}
                              className="h-9 rounded-[10px] px-2.5 text-[12px] font-sans font-bold text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] tabular-nums focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-input)',
                                border: '1px solid var(--border-color)',
                              }}
                            />
                            <input
                              type="text"
                              value={draft.feedback}
                              onChange={(e) => updateTaskDraft(task, { feedback: e.target.value })}
                              placeholder="Note / feedback..."
                              aria-label={`Feedback for ${task.title}`}
                              className="col-span-2 h-9 rounded-[10px] px-2.5 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-input)',
                                border: '1px solid var(--border-color)',
                              }}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSaveTaskGrade(task)}
                            className="w-full h-9 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer"
                            style={{
                              backgroundColor: 'var(--btn-primary-bg)',
                              color: 'var(--btn-primary-text)',
                            }}
                          >
                            <Save className="w-3.5 h-3.5" />
                            Save Grade
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Group 2: Not Submitted Assignments */}
            <section
              className="rounded-[18px] p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[var(--status-danger-text)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Not Submitted ({notSubmittedTasks.length})
                  </h3>
                </div>
              </div>

              {notSubmittedTasks.length === 0 ? (
                <p className="text-[12px] font-sans font-semibold text-[var(--status-text)] py-1">
                  All course assignments have been submitted.
                </p>
              ) : (
                <div className="space-y-2">
                  {notSubmittedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-[13px] px-3 py-2.5 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--status-danger-bg)',
                        border: '1px solid var(--status-danger-border)',
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {task.title}
                        </p>
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums mt-0.5">
                          Due {task.dueDate} · No file uploaded
                        </p>
                      </div>
                      <span className="text-[11px] font-sans font-extrabold text-[var(--status-danger-text)] shrink-0">
                        Missing
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: READ-ONLY ATTENDANCE + EXCUSE (FILES, PHOTOS & NOTE)     */}
        {/* =============================================================== */}
        {activeTab === 'attendance' && (
          <div className="space-y-3.5">
            {/* Read-Only Lectures & Sections Log */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-[var(--text-accent)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Attendance Record
                  </h3>
                </div>
                <span className="text-[11.5px] font-sans font-extrabold text-[var(--status-text)] tabular-nums">
                  {attendanceSummary.pct}%
                </span>
              </div>

              <p
                className="text-[11px] font-sans text-[var(--text-secondary)] rounded-[10px] px-3 py-2"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                View only — attendance is edited inside each Section or Doctor&apos;s Lecture.
              </p>

              {/* Sections vs Lectures Read-Only Toggle */}
              <div
                className="p-1 rounded-[12px] grid grid-cols-2 gap-1"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setAttendanceKind('Section')}
                  className="py-1.5 px-2 rounded-[9px] text-[11.5px] font-sans font-semibold cursor-pointer tabular-nums"
                  style={{
                    backgroundColor:
                      attendanceKind === 'Section' ? 'var(--pill-active-bg)' : 'transparent',
                    color:
                      attendanceKind === 'Section'
                        ? 'var(--pill-active-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  Sections ({attendanceSummary.sectionsAttended}/{attendanceSummary.sectionsHeld})
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceKind('Lecture')}
                  className="py-1.5 px-2 rounded-[9px] text-[11.5px] font-sans font-semibold cursor-pointer tabular-nums"
                  style={{
                    backgroundColor:
                      attendanceKind === 'Lecture' ? 'var(--pill-active-bg)' : 'transparent',
                    color:
                      attendanceKind === 'Lecture'
                        ? 'var(--pill-active-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  Lectures ({attendanceSummary.lecturesAttended}/{attendanceSummary.lecturesHeld})
                </button>
              </div>

              {/* Strictly Read-Only Attendance Rows */}
              <div className="space-y-1.5">
                {activeAttendanceSlots.map((slot) => {
                  const isUpcoming = slot.defaultStatus === 'upcoming';
                  const mark = isUpcoming
                    ? null
                    : buildDefaultAttendanceForStudent(activeStudent, attendanceKind, slot.number);

                  return (
                    <div
                      key={`${attendanceKind}-${slot.number}`}
                      className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border:
                          slot.number === CURRENT_SEMESTER_WEEK
                            ? '1px solid var(--border-tan)'
                            : '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[11px] font-sans font-extrabold tabular-nums shrink-0"
                          style={{
                            backgroundColor:
                              mark === 'present'
                                ? 'var(--status-bg)'
                                : mark === 'absent'
                                  ? 'var(--status-danger-bg)'
                                  : 'var(--bg-card)',
                            color:
                              mark === 'present'
                                ? 'var(--status-text)'
                                : mark === 'late'
                                  ? '#D97706'
                                  : mark === 'absent'
                                    ? 'var(--status-danger-text)'
                                    : 'var(--text-secondary)',
                          }}
                        >
                          {String(slot.number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                            {attendanceKind} {slot.number} · {slot.title}
                          </p>
                          <p className="text-[10px] font-sans text-[var(--text-secondary)]">
                            {slot.weekLabel}
                          </p>
                        </div>
                      </div>

                      {isUpcoming ? (
                        <span className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)] shrink-0">
                          Upcoming
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-sans font-bold shrink-0"
                          style={{
                            color:
                              mark === 'present'
                                ? 'var(--status-text)'
                                : mark === 'late'
                                  ? '#D97706'
                                  : 'var(--status-danger-text)',
                          }}
                        >
                          {mark === 'present' && <Check className="w-3.5 h-3.5" />}
                          {mark === 'late' && <Clock className="w-3.5 h-3.5" />}
                          {mark === 'absent' && <X className="w-3.5 h-3.5" />}
                          <span>
                            {mark === 'present' ? 'Present' : mark === 'late' ? 'Late' : 'Absent'}
                          </span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Excuse Card Underneath Attendance (Note + Upload Photos & Files) */}
            <section
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1.5px solid var(--border-tan)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-[var(--text-accent)]" />
                  <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                    Excuse
                  </h3>
                </div>
                {studentExcuses.length > 0 && (
                  <span className="text-[11px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                    {studentExcuses.length} Saved
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveExcuse} className="space-y-2.5">
                {/* Optional Session Pick if Student Has Absent Sessions */}
                {attendanceSummary.absentSessions.length > 0 && (
                  <select
                    value={excuseSessionLabel}
                    onChange={(e) => setExcuseSessionLabel(e.target.value)}
                    aria-label="Select absence for excuse"
                    className="w-full h-10 rounded-[11px] px-3 text-[12px] font-sans font-semibold text-[var(--text-primary)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {attendanceSummary.absentSessions.map((lbl) => (
                      <option key={lbl} value={lbl}>
                        {lbl}
                      </option>
                    ))}
                    <option value="General Absence Excuse">General Absence Excuse</option>
                  </select>
                )}

                {/* Written Excuse Reason */}
                <textarea
                  rows={3}
                  value={excuseNote}
                  onChange={(e) => setExcuseNote(e.target.value)}
                  placeholder="Write excuse reason or notes (e.g. medical report, official permission)..."
                  className="w-full rounded-[12px] px-3 py-2.5 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />

                {/* Upload Files & Photos Row */}
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className="h-10 px-3 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px dashed var(--border-tan)',
                    }}
                  >
                    <ImageIcon className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                    <span>Upload Photos</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handlePickExcuseFiles(e.target.files);
                        }
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  <label
                    className="h-10 px-3 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px dashed var(--border-tan)',
                    }}
                  >
                    <Upload className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                    <span>Upload Files</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handlePickExcuseFiles(e.target.files);
                        }
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Draft Attached Photos / Files Preview */}
                {excuseDraftFiles.length > 0 && (
                  <div className="space-y-1.5">
                    {excuseDraftFiles.map((att) => (
                      <div
                        key={att.id}
                        className="rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {att.isImage ? (
                            <img
                              src={att.objectUrl}
                              alt={att.name}
                              className="w-9 h-9 rounded-[7px] object-cover shrink-0 border border-[var(--border-color)]"
                            />
                          ) : (
                            <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-[11.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                              {att.name}
                            </p>
                            <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                              {att.size}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveDraftExcuseFile(att.id)}
                          aria-label={`Remove ${att.name}`}
                          className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--status-danger-text)] cursor-pointer shrink-0"
                          style={{ backgroundColor: 'var(--status-danger-bg)' }}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12.5px] font-sans font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <Save className="w-4 h-4" />
                  Save Excuse
                </button>
              </form>

              {/* Saved Excuses List */}
              {studentExcuses.length > 0 && (
                <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--border-color)' }}>
                  <p className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Recorded Excuses ({studentExcuses.length})
                  </p>
                  {studentExcuses.map((exc) => (
                    <div
                      key={exc.id}
                      className="rounded-[13px] p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-sans font-bold text-[var(--text-accent)] truncate">
                            {exc.sessionLabel}
                          </p>
                          <p className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums">
                            Saved at {exc.createdAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteExcuse(exc)}
                          aria-label="Delete excuse"
                          className="w-7 h-7 rounded-[8px] inline-flex items-center justify-center cursor-pointer shrink-0"
                          style={{
                            backgroundColor: 'var(--status-danger-bg)',
                            color: 'var(--status-danger-text)',
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {exc.note && (
                        <p className="text-[12px] font-sans text-[var(--text-primary)] leading-relaxed">
                          {exc.note}
                        </p>
                      )}

                      {exc.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-0.5">
                          {exc.attachments.map((att) => (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() =>
                                setPreviewFile({
                                  subtitle: `${activeStudent.name} · Excuse Attachment`,
                                  title: exc.sessionLabel,
                                  fileName: att.name,
                                  fileSize: att.size,
                                  meta: `Attached at ${exc.createdAt}`,
                                  description: exc.note,
                                  objectUrl: att.objectUrl,
                                  isImage: att.isImage,
                                  isPdf: att.isPdf,
                                })
                              }
                              className="rounded-[10px] p-1.5 pr-2.5 flex items-center gap-2 cursor-pointer max-w-full"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                border: '1px solid var(--border-tan)',
                              }}
                            >
                              {att.isImage ? (
                                <img
                                  src={att.objectUrl}
                                  alt={att.name}
                                  className="w-8 h-8 rounded-[6px] object-cover shrink-0"
                                />
                              ) : (
                                <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0 ml-1" />
                              )}
                              <span className="text-[11px] font-sans font-bold text-[var(--text-primary)] truncate max-w-[160px]">
                                {att.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* In-App File & Photo Viewer Modal */}
        {previewFile && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewFile.fileName}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3"
            onClick={() => setPreviewFile(null)}
          >
            <div
              className="w-full max-w-[400px] max-h-[82dvh] rounded-[22px] overflow-hidden flex flex-col shadow-2xl"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                border: '1px solid var(--border-tan)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="px-4 py-3.5 flex items-center justify-between gap-2 border-b"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="min-w-0">
                  <p className="text-[10.5px] font-sans font-bold text-[var(--text-accent)] truncate">
                    {previewFile.subtitle}
                  </p>
                  <h3 className="text-[14px] font-serif font-bold text-[var(--text-primary)] truncate">
                    {previewFile.fileName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  aria-label="Close file preview"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3">
                {previewFile.objectUrl && previewFile.isImage ? (
                  <img
                    src={previewFile.objectUrl}
                    alt={previewFile.fileName}
                    className="w-full max-h-[52dvh] object-contain rounded-[12px] bg-black/20 border border-[var(--border-color)]"
                  />
                ) : previewFile.objectUrl && previewFile.isPdf ? (
                  <iframe
                    src={previewFile.objectUrl}
                    title={previewFile.fileName}
                    className="w-full h-[52dvh] rounded-[12px] bg-white border border-[var(--border-color)]"
                  />
                ) : (
                  <div
                    className="rounded-[14px] p-4 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-sans font-bold text-[var(--text-primary)]">
                        <BookOpen className="w-4 h-4 text-[var(--text-accent)]" />
                        {previewFile.title}
                      </span>
                      <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums shrink-0">
                        {previewFile.fileSize}
                      </span>
                    </div>
                    {previewFile.meta && (
                      <p className="text-[11.5px] font-sans font-semibold text-[var(--status-text)]">
                        {previewFile.meta}
                      </p>
                    )}
                    {previewFile.description && (
                      <p className="text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-[var(--border-color)]">
                        {previewFile.description}
                      </p>
                    )}
                  </div>
                )}

                {previewFile.objectUrl && (
                  <a
                    href={previewFile.objectUrl}
                    download={previewFile.fileName}
                    className="w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <FileText className="w-4 h-4" />
                    Download {previewFile.fileName}
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STEP 1: CHOOSE FROM 3 SQUARE GROUP CARDS
  // =========================================================================
  if (!groupChosen) {
    return (
      <div className="space-y-4">
        <div className="px-0.5">
          <h2 className="text-[17px] font-serif font-bold text-[var(--text-primary)]">
            My Groups
          </h2>
          <p className="text-[12px] font-sans text-[var(--text-secondary)] mt-0.5">
            {member.courseCode} · Select a group to view student profiles
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {availableGroups.map((grp) => {
            const studentsInGrp = FACULTY_STUDENTS_BY_GROUP[grp] ?? [];
            const isSelected = grp === selectedGroup;

            return (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  onSelectGroup(grp);
                  setGroupChosen(true);
                  setSearchQuery('');
                }}
                className="aspect-square rounded-[20px] p-3 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-transform active:scale-[0.97] hover:opacity-95"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: isSelected
                    ? '1.5px solid var(--border-tan)'
                    : '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span className="text-[10px] font-sans font-bold tracking-[0.08em] uppercase text-[var(--text-accent)]">
                  Group
                </span>
                <span className="text-[30px] font-serif font-extrabold text-[var(--text-primary)] leading-none">
                  {grp}
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums mt-0.5">
                  <Users className="w-3 h-3 text-[var(--text-accent)]" />
                  {studentsInGrp.length}
                </span>
                <span className="text-[10px] font-sans font-medium text-[var(--text-secondary)]">
                  Students
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: STUDENTS LIST IN SELECTED GROUP
  // =========================================================================
  return (
    <div className="space-y-3.5 pb-6">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
          Group {selectedGroup} Students
        </h2>
        <span className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
          {groupStudents.length} Students
        </span>
      </div>

      {/* Search Students in This Group */}
      <div
        className="rounded-[14px] px-3.5 h-10 flex items-center gap-2"
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
        }}
      >
        <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search Group ${selectedGroup} by name or ID...`}
          className="w-full bg-transparent text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Student Roster Cards */}
      <div className="space-y-2">
        {filteredGroupStudents.length === 0 ? (
          <div
            className="rounded-[16px] p-6 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
              No students found matching &ldquo;{searchQuery.trim()}&rdquo;
            </p>
          </div>
        ) : (
          filteredGroupStudents.map((student) => {
            const { scores } = getStudentScores(student);
            const total = computeTotalScore(scores);
            const letter = scoreToLetterGrade(total);
            const att = getStudentAttendanceSummary(student);
            const tasks = buildStudentAssignments(
              student,
              member.courseCode,
              studentAssignments,
              assignmentGradeOverrides
            );
            const submitted = tasks.filter((t) => t.status === 'Submitted').length;
            const isPrimary = isPrimaryStudentId(student.universityId);

            return (
              <button
                key={student.id}
                type="button"
                onClick={() => handleOpenStudent(student)}
                className="w-full text-left rounded-[16px] px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer transition-opacity hover:opacity-95"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: isPrimary
                    ? '1.5px solid var(--border-tan)'
                    : '1px solid var(--border-color)',
                  boxShadow: isPrimary ? 'var(--shadow-card)' : undefined,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-accent)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <User className="w-4 h-4" />
                  </span>

                  <div className="min-w-0">
                    <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                      {student.name}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] font-sans text-[var(--text-secondary)] mt-0.5 tabular-nums flex-wrap">
                      <span>ID {student.universityId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[var(--text-accent)]">
                        {total}/100 ({letter})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[var(--status-text)]">
                        {att.pct}% Att.
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {submitted}/{tasks.length} Tasks
                      </span>
                    </div>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
});
