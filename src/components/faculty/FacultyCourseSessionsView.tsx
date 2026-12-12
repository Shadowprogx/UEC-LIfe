import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileQuestion,
  FileText,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  CourseExtras,
  CourseQuizItem,
  CourseSectionMaterial,
  ScheduleSession,
} from '../../data/campusData';
import {
  CURRENT_SEMESTER_WEEK,
  CourseSessionKind,
  getCourseSessions,
} from '../../data/courseSessionsData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  FacultyStudent,
  isPrimaryStudentId,
} from '../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { clampScore } from '../../utils/safeValidation';
import { FacultyScheduleView } from './FacultyScheduleView';

type AttendanceMark = 'present' | 'late' | 'absent';

interface SavedSessionSnapshot {
  marks: Record<string, AttendanceMark>;
  guestStudentIds: string[];
  quizScores: Record<string, number>; // studentId -> score
  bonusScores: Record<string, number>; // studentId -> bonus (0..5)
  savedAt: string;
}

export interface SessionFocusRequest {
  group: FacultyGroupCode;
  sessionNumber?: number;
  innerTab?: 'attendance' | 'quiz';
  token: number;
}

interface SectionPdfEntry {
  id: string;
  title: string;
  fileName: string;
  fileSize: string;
  summary: string;
  keyPoints: string[];
  objectUrl?: string;
  isPdf?: boolean;
}

interface FacultyCourseSessionsViewProps {
  member: FacultyMemberProfile;
  schedulesByGroup?: Record<FacultyGroupCode, ScheduleSession[]>;
  courseExtras?: CourseExtras;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  onAddQuiz: (courseCode: string, quiz: CourseQuizItem) => void;
  onDeleteQuiz?: (courseCode: string, quizId: string) => void;
  onGradeQuiz: (courseCode: string, quizId: string, score: number) => void;
  onAddSectionMaterial?: (courseCode: string, material: CourseSectionMaterial) => void;
  onDeleteSectionMaterial?: (courseCode: string, materialId: string) => void;
  onSyncPrimaryStudentAttendance: (
    courseCode: string,
    group: FacultyGroupCode,
    status: 'Present' | 'Absent',
    sessionTitle?: string,
    sessionType?: 'Lecture' | 'Section'
  ) => void;
  onSyncPrimaryStudentBonus?: (
    courseCode: string,
    bonusPoints: number,
    note?: string
  ) => void;
  focusRequest?: SessionFocusRequest | null;
  resetToGroupPickerToken?: number;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function buildDefaultMarksForSession(
  group: FacultyGroupCode,
  sessionNumber: number
): Record<string, AttendanceMark> {
  const students = FACULTY_STUDENTS_BY_GROUP[group] || [];
  const marks: Record<string, AttendanceMark> = {};
  for (const st of students) {
    const num = Number(st.id.replace(/\D/g, '')) || 1;
    if (isPrimaryStudentId(st.universityId)) {
      marks[st.id] = sessionNumber === 4 ? 'absent' : 'present';
    } else {
      const seed = (num + sessionNumber * 3) % 9;
      marks[st.id] = seed === 0 ? 'absent' : seed === 4 ? 'late' : 'present';
    }
  }
  return marks;
}

function buildDefaultQuizScores(
  students: FacultyStudent[],
  maxScore: number,
  primaryExistingScore?: number
): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const st of students) {
    if (isPrimaryStudentId(st.universityId) && primaryExistingScore !== undefined) {
      scores[st.id] = primaryExistingScore;
    } else {
      const seed = Number(st.id.replace(/\D/g, '')) || 2;
      const base = Math.max(5, maxScore - 3 + (seed % 4));
      scores[st.id] = Math.min(maxScore, base);
    }
  }
  return scores;
}

export const FacultyCourseSessionsView = memo(function FacultyCourseSessionsView({
  member,
  schedulesByGroup,
  courseExtras,
  selectedGroup,
  onSelectGroup,
  onAddQuiz,
  onDeleteQuiz,
  onGradeQuiz,
  onAddSectionMaterial,
  onDeleteSectionMaterial,
  onSyncPrimaryStudentAttendance,
  onSyncPrimaryStudentBonus,
  focusRequest,
  resetToGroupPickerToken,
  registerBackHandler,
}: FacultyCourseSessionsViewProps) {
  const isDoctor = member.role === 'Doctor';
  const sessionKind: CourseSessionKind = isDoctor ? 'Lecture' : 'Section';
  const pluralLabel = isDoctor ? 'Lectures' : 'Sections';
  const availableGroups: FacultyGroupCode[] = useMemo(
    () => (!isDoctor && member.assignedGroups?.length ? member.assignedGroups : FACULTY_GROUPS),
    [isDoctor, member.assignedGroups]
  );

  // Doctor can view Timetable; TA uses 3-step flow: 3 Square Group Cards -> 14 Sections -> Section Page
  const [viewMode, setViewMode] = useState<'sessions' | 'timetable'>('sessions');
  const [taGroupSelected, setTaGroupSelected] = useState<boolean>(() => Boolean(focusRequest));
  const [activeSessionNumber, setActiveSessionNumber] = useState<number | null>(
    () => focusRequest?.sessionNumber ?? null
  );
  const prevResetTokenRef = useRef<number | undefined>(resetToGroupPickerToken);
  const prevCourseCodeRef = useRef<string>(member.courseCode);

  // Uploaded PDFs (multiple allowed) per `${courseCode}-${slotNumber}` + active in-app PDF preview modal
  const [uploadedPdfs, setUploadedPdfs] = useState<Record<string, SectionPdfEntry[]>>({});
  const [removedPdfIds, setRemovedPdfIds] = useState<Record<string, boolean>>({});
  const [previewPdf, setPreviewPdf] = useState<(SectionPdfEntry & { sectionNumber: number }) | null>(
    null
  );

  // Per-session full snapshots keyed by `${courseCode}-${group}-${sessionNumber}`
  const [sessionStore, setSessionStore] = useState<Record<string, SavedSessionSnapshot>>({});

  // Live working draft for the currently open (Group, Section #)
  const [draftMarks, setDraftMarks] = useState<Record<string, AttendanceMark>>({});
  const [draftGuestIds, setDraftGuestIds] = useState<string[]>([]);
  const [draftQuizScores, setDraftQuizScores] = useState<Record<string, number>>({});
  const [draftBonusScores, setDraftBonusScores] = useState<Record<string, number>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Session QR Code state
  const [qrActive, setQrActive] = useState(false);
  const [sessionCode, setSessionCode] = useState(() => generateSixDigitCode());
  const [secondsLeft, setSecondsLeft] = useState(60);

  // Roster Search + Global Add-Student Search
  const [rosterSearch, setRosterSearch] = useState('');
  const debouncedRosterSearch = useDebouncedValue(rosterSearch, 140);
  const [showAddStudentPanel, setShowAddStudentPanel] = useState(false);
  const [addStudentQuery, setAddStudentQuery] = useState('');
  const debouncedAddQuery = useDebouncedValue(addStudentQuery, 140);

  // Feedback Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Inline Quiz Creation State inside this Section
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDuration, setQuizDuration] = useState('20 min');
  const [quizMaxScore, setQuizMaxScore] = useState('10');

  const sessions = useMemo(
    () => getCourseSessions(member.courseCode, sessionKind),
    [member.courseCode, sessionKind]
  );

  const courseQuizzes = courseExtras?.quizzes ?? [];

  const quizzesBySession = useMemo(() => {
    const map = new Map<number, CourseQuizItem[]>();
    courseQuizzes.forEach((qz, idx) => {
      const slot = qz.sessionNumber ?? (idx === 0 ? 4 : idx === 1 ? 8 : CURRENT_SEMESTER_WEEK);
      const list = map.get(slot) ?? [];
      list.push(qz);
      map.set(slot, list);
    });
    return map;
  }, [courseQuizzes]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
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

  const getSessionKey = useCallback(
    (group: FacultyGroupCode, sessionNum: number) =>
      `${member.courseCode}-${group}-${sessionNum}`,
    [member.courseCode]
  );

  const loadSessionDraft = useCallback(
    (group: FacultyGroupCode, sessionNum: number) => {
      const key = getSessionKey(group, sessionNum);
      const saved = sessionStore[key];
      const baseGroupStudents = FACULTY_STUDENTS_BY_GROUP[group] || [];
      const activeQuiz = (quizzesBySession.get(sessionNum) ?? [])[0];

      if (saved) {
        setDraftMarks({ ...saved.marks });
        setDraftGuestIds([...saved.guestStudentIds]);
        setDraftQuizScores({ ...saved.quizScores });
        setDraftBonusScores({ ...saved.bonusScores });
      } else {
        setDraftMarks(buildDefaultMarksForSession(group, sessionNum));
        setDraftGuestIds([]);
        setDraftQuizScores(
          activeQuiz
            ? buildDefaultQuizScores(baseGroupStudents, activeQuiz.maxScore, activeQuiz.score)
            : {}
        );
        setDraftBonusScores({});
      }
      setHasUnsavedChanges(false);
    },
    [getSessionKey, sessionStore, quizzesBySession]
  );

  // Respond to external focus requests (e.g. tapping a Group card or Active Section on Dashboard)
  useEffect(() => {
    if (!focusRequest) return;
    onSelectGroup(focusRequest.group);
    setViewMode('sessions');
    setTaGroupSelected(true);
    if (focusRequest.sessionNumber !== undefined) {
      setActiveSessionNumber(focusRequest.sessionNumber);
      loadSessionDraft(focusRequest.group, focusRequest.sessionNumber);
    } else {
      setActiveSessionNumber(null);
    }
    setRosterSearch('');
    setShowAddStudentPanel(false);
    setAddStudentQuery('');
    setShowQuizForm(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  // Reset TA Sections view to the 3 Square Group Cards ONLY when Sections tab is explicitly re-tapped
  useEffect(() => {
    if (prevResetTokenRef.current === resetToGroupPickerToken) return;
    prevResetTokenRef.current = resetToGroupPickerToken;
    if (!resetToGroupPickerToken || isDoctor) return;
    setTaGroupSelected(false);
    setActiveSessionNumber(null);
    setQrActive(false);
    setShowQuizForm(false);
    setShowAddStudentPanel(false);
  }, [resetToGroupPickerToken, isDoctor]);

  // Register step-by-step back navigation for the single top header Back arrow (TA Portal)
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (previewPdf) {
        setPreviewPdf(null);
        return true;
      }
      if (activeSessionNumber !== null) {
        setActiveSessionNumber(null);
        setQrActive(false);
        return true;
      }
      if (!isDoctor && taGroupSelected) {
        setTaGroupSelected(false);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, previewPdf, activeSessionNumber, isDoctor, taGroupSelected]);

  // Reset detail selection ONLY when switching to a different course (not on initial mount!)
  useEffect(() => {
    if (prevCourseCodeRef.current === member.courseCode) return;
    prevCourseCodeRef.current = member.courseCode;
    setTaGroupSelected(false);
    setActiveSessionNumber(null);
    setQrActive(false);
    setShowQuizForm(false);
    setShowAddStudentPanel(false);
  }, [member.courseCode]);

  const getSectionPdfs = useCallback(
    (slotNumber: number): SectionPdfEntry[] => {
      const localKey = `${member.courseCode}-${slotNumber}`;
      const localList = (uploadedPdfs[localKey] ?? []).filter((p) => !removedPdfIds[p.id]);
      const localIds = new Set(localList.map((p) => p.id));

      const existingSections = (courseExtras?.sections ?? []).filter(
        (sec) => !removedPdfIds[sec.id] && !localIds.has(sec.id)
      );

      const exactMatches = existingSections.filter((sec) => {
        const match = sec.sectionLabel.match(/\b(?:Section|Lab|Sheet)\s*0?(\d+)\b/i);
        return match ? Number(match[1]) === slotNumber : false;
      });

      const courseMatches =
        exactMatches.length > 0
          ? exactMatches
          : slotNumber <= existingSections.length
            ? [existingSections[slotNumber - 1]].filter((sec) => {
                const match = sec.sectionLabel.match(/\b(?:Section|Lab|Sheet)\s*0?(\d+)\b/i);
                return !match || Number(match[1]) === slotNumber;
              })
            : [];

      const mappedCoursePdfs: SectionPdfEntry[] = courseMatches.map((sec) => ({
        id: sec.id,
        title: sec.title,
        fileName: sec.fileName,
        fileSize: sec.fileSize,
        summary: sec.summary,
        keyPoints: sec.keyPoints,
      }));

      return [...localList, ...mappedCoursePdfs];
    },
    [member.courseCode, uploadedPdfs, removedPdfIds, courseExtras?.sections]
  );

  const handleUploadSectionPdfs = useCallback(
    (slotNumber: number, slotTitle: string, files: FileList | File[]) => {
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;

      const localKey = `${member.courseCode}-${slotNumber}`;
      const baseTime = Date.now();
      const newEntries: SectionPdfEntry[] = [];

      fileArray.forEach((file, idx) => {
        const kb = Math.max(1, Math.round(file.size / 1024));
        const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
        const objectUrl = URL.createObjectURL(file);
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const id = `sec-pdf-${baseTime}-${idx}`;

        const entry: SectionPdfEntry = {
          id,
          title: `Section ${slotNumber} · ${slotTitle}`,
          fileName: file.name,
          fileSize: sizeLabel,
          summary: `Section ${slotNumber} PDF sheet uploaded by ${member.name} for Group ${selectedGroup}.`,
          keyPoints: [
            `Section ${slotNumber}: ${slotTitle}`,
            `Uploaded for Group ${selectedGroup}`,
            'Synced to Student Portal Courses',
          ],
          objectUrl,
          isPdf,
        };
        newEntries.push(entry);

        if (onAddSectionMaterial) {
          onAddSectionMaterial(member.courseCode, {
            id,
            title: entry.title,
            sectionLabel: `Section ${slotNumber} · Group ${selectedGroup}`,
            taName: member.name,
            schedule: member.officeHours,
            room: member.office,
            fileName: file.name,
            fileSize: sizeLabel,
            summary: entry.summary,
            keyPoints: entry.keyPoints,
          });
        }
      });

      setUploadedPdfs((prev) => ({
        ...prev,
        [localKey]: [...newEntries, ...(prev[localKey] ?? [])],
      }));

      showToast(
        newEntries.length === 1
          ? `Added "${newEntries[0].fileName}" to Section ${slotNumber}`
          : `Added ${newEntries.length} PDFs to Section ${slotNumber}`
      );
    },
    [member, selectedGroup, onAddSectionMaterial, showToast]
  );

  const handleRemoveSectionPdf = useCallback(
    (slotNumber: number, pdf: SectionPdfEntry) => {
      const localKey = `${member.courseCode}-${slotNumber}`;
      if (pdf.objectUrl) {
        URL.revokeObjectURL(pdf.objectUrl);
      }
      setUploadedPdfs((prev) => ({
        ...prev,
        [localKey]: (prev[localKey] ?? []).filter((item) => item.id !== pdf.id),
      }));
      setRemovedPdfIds((prev) => ({ ...prev, [pdf.id]: true }));
      if (onDeleteSectionMaterial) {
        onDeleteSectionMaterial(member.courseCode, pdf.id);
      }
      showToast(`Removed "${pdf.fileName}"`);
    },
    [member.courseCode, onDeleteSectionMaterial, showToast]
  );

  // Ensure TA never stays in timetable mode
  useEffect(() => {
    if (!isDoctor && viewMode === 'timetable') {
      setViewMode('sessions');
    }
  }, [isDoctor, viewMode]);

  // Rotating 60s QR code timer
  useEffect(() => {
    if (!qrActive || activeSessionNumber === null) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSessionCode(generateSixDigitCode());
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qrActive, activeSessionNumber]);

  const activeSession = useMemo(
    () =>
      activeSessionNumber !== null
        ? sessions.find((s) => s.number === activeSessionNumber) ?? null
        : null,
    [sessions, activeSessionNumber]
  );

  const activeSessionQuizzes = useMemo(
    () => (activeSessionNumber !== null ? quizzesBySession.get(activeSessionNumber) ?? [] : []),
    [quizzesBySession, activeSessionNumber]
  );
  const primaryQuiz = activeSessionQuizzes[0] ?? null;

  const groupStudents = useMemo(
    () => FACULTY_STUDENTS_BY_GROUP[selectedGroup] || [],
    [selectedGroup]
  );

  // Combine Group Students + Search-Added Guest Students for this session
  const sessionRoster = useMemo(() => {
    const baseIds = new Set(groupStudents.map((s) => s.id));
    const guests = draftGuestIds
      .filter((id) => !baseIds.has(id))
      .map((id) => FACULTY_STUDENTS.find((s) => s.id === id))
      .filter((s): s is FacultyStudent => Boolean(s));
    return [...guests, ...groupStudents];
  }, [groupStudents, draftGuestIds]);

  const guestIdSet = useMemo(() => new Set(draftGuestIds), [draftGuestIds]);

  const filteredRoster = useMemo(() => {
    const q = debouncedRosterSearch.trim().toLowerCase();
    if (!q) return sessionRoster;
    return sessionRoster.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.universityId.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        (isPrimaryStudentId(s.universityId) && ('shady waleed'.includes(q) || q === '477'))
    );
  }, [sessionRoster, debouncedRosterSearch]);

  // Global search across ALL 155 UEC students to add someone into THIS session
  const addStudentMatches = useMemo(() => {
    const q = debouncedAddQuery.trim().toLowerCase();
    const existingIds = new Set(sessionRoster.map((s) => s.id));
    if (!q) {
      return FACULTY_STUDENTS.filter((s) => !existingIds.has(s.id)).slice(0, 6);
    }
    return FACULTY_STUDENTS.filter((s) => {
      if (existingIds.has(s.id)) return false;
      return (
        s.name.toLowerCase().includes(q) ||
        s.universityId.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        (isPrimaryStudentId(s.universityId) && ('shady waleed'.includes(q) || q === '477'))
      );
    }).slice(0, 8);
  }, [debouncedAddQuery, sessionRoster]);

  const handleOpenSession = (sessionNumber: number) => {
    setActiveSessionNumber(sessionNumber);
    loadSessionDraft(selectedGroup, sessionNumber);
    setRosterSearch('');
    setShowAddStudentPanel(false);
    setAddStudentQuery('');
    setShowQuizForm(false);
    setQrActive(false);
  };

  const handleSwitchGroupWhileOpen = (nextGroup: FacultyGroupCode) => {
    onSelectGroup(nextGroup);
    if (activeSessionNumber !== null) {
      loadSessionDraft(nextGroup, activeSessionNumber);
    }
  };

  const handleSetMark = useCallback((studentId: string, mark: AttendanceMark) => {
    setDraftMarks((prev) => ({ ...prev, [studentId]: mark }));
    setHasUnsavedChanges(true);
  }, []);

  const handleSetQuizScore = useCallback((studentId: string, value: number, max: number) => {
    const clamped = clampScore(value, 0, max);
    setDraftQuizScores((prev) => ({ ...prev, [studentId]: clamped }));
    setHasUnsavedChanges(true);
  }, []);

  const handleAdjustBonus = useCallback((studentId: string, delta: number) => {
    setDraftBonusScores((prev) => {
      const current = prev[studentId] ?? 0;
      const next = Math.max(0, Math.min(5, Math.round((current + delta) * 2) / 2));
      return { ...prev, [studentId]: next };
    });
    setHasUnsavedChanges(true);
  }, []);

  const handleAddGuestStudent = useCallback(
    (student: FacultyStudent) => {
      setDraftGuestIds((prev) => (prev.includes(student.id) ? prev : [student.id, ...prev]));
      setDraftMarks((prev) => ({ ...prev, [student.id]: 'present' }));
      if (primaryQuiz) {
        setDraftQuizScores((prev) => ({
          ...prev,
          [student.id]: prev[student.id] ?? primaryQuiz.maxScore,
        }));
      }
      setHasUnsavedChanges(true);
      setAddStudentQuery('');
      showToast(`Added ${student.name} (Group ${student.group}) to this ${sessionKind}`);
    },
    [primaryQuiz, sessionKind, showToast]
  );

  const handleRemoveGuestStudent = useCallback((studentId: string) => {
    setDraftGuestIds((prev) => prev.filter((id) => id !== studentId));
    setHasUnsavedChanges(true);
  }, []);

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceMark> = {};
    for (const st of sessionRoster) {
      next[st.id] = 'present';
    }
    setDraftMarks(next);
    setHasUnsavedChanges(true);
  };

  const handleCreateSessionQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim() || !activeSession) return;

    const maxScoreNum = Math.max(1, Math.min(30, Number(quizMaxScore) || 10));
    const newQuiz: CourseQuizItem = {
      id: `qz-${Date.now()}`,
      title: quizTitle.trim(),
      topic: activeSession.title,
      date: `${sessionKind} ${activeSession.number} · Group ${selectedGroup}`,
      duration: quizDuration.trim() || '20 min',
      status: 'Upcoming',
      maxScore: maxScoreNum,
      fileName: `${member.courseCode}_${sessionKind}${activeSession.number}_Quiz.pdf`,
      sessionNumber: activeSession.number,
    };

    onAddQuiz(member.courseCode, newQuiz);
    setDraftQuizScores((prev) => {
      const defaults = buildDefaultQuizScores(sessionRoster, maxScoreNum);
      return { ...defaults, ...prev };
    });
    setQuizTitle('');
    setShowQuizForm(false);
    setHasUnsavedChanges(true);
    showToast(`Quiz added — enter each student's grade & tap Save`);
  };

  const handleRemoveSessionQuiz = () => {
    if (!primaryQuiz || !onDeleteQuiz) return;
    const removedTitle = primaryQuiz.title;
    onDeleteQuiz(member.courseCode, primaryQuiz.id);
    setDraftQuizScores({});
    setHasUnsavedChanges(true);
    showToast(`Removed "${removedTitle}"`);
  };

  // SAVE ENTIRE SESSION (Attendance + Guests + Quiz Scores + Bonus) & SYNC LIVE TO STUDENT PORTAL
  const handleSaveSession = () => {
    if (activeSessionNumber === null || !activeSession) return;
    const key = getSessionKey(selectedGroup, activeSessionNumber);
    const savedAt = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setSessionStore((prev) => ({
      ...prev,
      [key]: {
        marks: { ...draftMarks },
        guestStudentIds: [...draftGuestIds],
        quizScores: { ...draftQuizScores },
        bonusScores: { ...draftBonusScores },
        savedAt,
      },
    }));
    setHasUnsavedChanges(false);

    // Check if primary Student ID 26100477 is in this session (either Group C2 OR added via Search!)
    const primaryStudent = sessionRoster.find((s) => isPrimaryStudentId(s.universityId));
    const syncedParts: string[] = [];

    if (primaryStudent) {
      // 1. Sync Attendance to Student Schedule + Courses -> Attendance Log
      const mark = draftMarks[primaryStudent.id] || 'present';
      const syncedStatus: 'Present' | 'Absent' = mark === 'absent' ? 'Absent' : 'Present';
      const fullTitle = `${sessionKind} ${activeSession.number} — ${activeSession.title} (Group ${selectedGroup})`;
      onSyncPrimaryStudentAttendance(
        member.courseCode,
        selectedGroup,
        syncedStatus,
        fullTitle,
        sessionKind
      );
      syncedParts.push(`Attendance (${syncedStatus})`);

      // 2. Sync Quiz score to Student Courses -> Quizzes & Student GPA
      if (primaryQuiz) {
        const rawScore = draftQuizScores[primaryStudent.id];
        if (rawScore !== undefined) {
          const clamped = clampScore(rawScore, 0, primaryQuiz.maxScore);
          onGradeQuiz(member.courseCode, primaryQuiz.id, clamped);
          syncedParts.push(`Quiz ${clamped}/${primaryQuiz.maxScore}`);
        }
      }

      // 3. Sync Bonus to Student GPA
      const bonusVal = draftBonusScores[primaryStudent.id] ?? 0;
      if (onSyncPrimaryStudentBonus && bonusVal > 0) {
        onSyncPrimaryStudentBonus(
          member.courseCode,
          bonusVal,
          `+${bonusVal} bonus in ${sessionKind} ${activeSession.number} (Group ${selectedGroup})`
        );
        syncedParts.push(`+${bonusVal} Bonus`);
      }
    }

    showToast(
      syncedParts.length > 0
        ? `Saved ${sessionKind} ${activeSession.number} · Synced ${syncedParts.join(' · ')}`
        : `Saved ${sessionKind} ${activeSession.number} (Group ${selectedGroup}) · ${sessionRoster.length} students`
    );
  };

  const activeStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let totalBonusCount = 0;
    for (const st of sessionRoster) {
      const m = draftMarks[st.id] || 'present';
      if (m === 'present') present += 1;
      else if (m === 'late') late += 1;
      else absent += 1;
      if ((draftBonusScores[st.id] ?? 0) > 0) totalBonusCount += 1;
    }
    const pct =
      sessionRoster.length > 0
        ? Math.round(((present + late) / sessionRoster.length) * 100)
        : 0;
    return { present, late, absent, pct, totalBonusCount };
  }, [sessionRoster, draftMarks, draftBonusScores]);

  const handleOpenSessionFromSchedule = useCallback(
    (group: FacultyGroupCode) => {
      onSelectGroup(group);
      setViewMode('sessions');
      setActiveSessionNumber(CURRENT_SEMESTER_WEEK);
      loadSessionDraft(group, CURRENT_SEMESTER_WEEK);
    },
    [onSelectGroup, loadSessionDraft]
  );

  // =========================================================================
  // DETAIL WORKSPACE: Selected (Group, Section N) — QR + Search Add + Roster (P/L/A + Quiz + Bonus) + Save
  // =========================================================================
  if (activeSession !== null) {
    const sessionPrefix = isDoctor ? 'L' : 'S';
    const currentKey = getSessionKey(selectedGroup, activeSession.number);
    const savedSnapshot = sessionStore[currentKey];
    const activeSectionPdfs = !isDoctor ? getSectionPdfs(activeSession.number) : [];

    return (
      <div className="space-y-3.5 pb-6">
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

        {/* Session Top Header + Group Switcher */}
        <div
          className="rounded-[18px] p-3.5 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            {!registerBackHandler ? (
              <button
                type="button"
                onClick={() => {
                  setActiveSessionNumber(null);
                  setQrActive(false);
                }}
                className="inline-flex items-center gap-1.5 text-[12px] font-sans font-semibold text-[var(--text-accent)] cursor-pointer min-h-[36px] pr-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Group {selectedGroup} · 14 {pluralLabel}
              </button>
            ) : (
              <span className="text-[11.5px] font-sans font-bold text-[var(--text-accent)]">
                {member.courseCode} · Group {selectedGroup}
              </span>
            )}
            <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
              {savedSnapshot ? `Saved ${savedSnapshot.savedAt}` : `Week ${activeSession.number} of 14`}
            </span>
          </div>

          <h2 className="text-[16.5px] font-serif font-bold text-[var(--text-primary)] leading-snug">
            {sessionKind} {activeSession.number} — {activeSession.title}
          </h2>

          {/* Group Pills (Doctor only; TA already picked group from the 3 square cards) */}
          {isDoctor && (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {availableGroups.map((grp) => {
                const active = grp === selectedGroup;
                return (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => handleSwitchGroupWhileOpen(grp)}
                    className="px-3 py-1.5 rounded-full text-[11px] font-sans font-semibold shrink-0 transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--pill-active-bg)' : 'var(--pill-inactive-bg)',
                      color: active ? 'var(--pill-active-text)' : 'var(--pill-inactive-text)',
                      border: active
                        ? '1px solid transparent'
                        : '1px solid var(--pill-inactive-border)',
                    }}
                  >
                    Group {grp}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 1. QR Code Generator for THIS Section & Group */}
        <section
          className="rounded-[18px] p-3.5 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                {sessionKind} {activeSession.number} · Group {selectedGroup}
              </p>
              <h3 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)]">
                Session QR Code
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setQrActive((prev) => !prev);
                setSessionCode(generateSixDigitCode());
                setSecondsLeft(60);
              }}
              className="h-9 px-3.5 rounded-[11px] text-[12px] font-sans font-semibold cursor-pointer transition-all shrink-0 inline-flex items-center gap-1.5"
              style={{
                backgroundColor: qrActive
                  ? 'var(--status-danger-bg)'
                  : 'var(--btn-primary-bg)',
                color: qrActive
                  ? 'var(--status-danger-text)'
                  : 'var(--btn-primary-text)',
                border: qrActive
                  ? '1px solid var(--status-danger-border)'
                  : '1px solid transparent',
              }}
            >
              <QrCode className="w-3.5 h-3.5" />
              {qrActive ? 'Stop QR' : 'Generate QR'}
            </button>
          </div>

          {qrActive && (
            <div
              className="rounded-[14px] p-3.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-tan)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-[10px] bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
                  <QrCode className="w-full h-full text-[#152154]" strokeWidth={1.7} />
                </div>
                <div>
                  <p className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)]">
                    UEC-{member.courseCode}-{sessionPrefix}
                    {activeSession.number}-{selectedGroup}
                  </p>
                  <p className="text-[22px] font-sans font-extrabold tracking-[0.14em] text-[var(--text-primary)] tabular-nums leading-tight">
                    {sessionCode}
                  </p>
                  <p className="text-[11px] font-sans font-semibold text-[var(--status-text)] tabular-nums">
                    Rotates in {secondsLeft}s
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSessionCode(generateSixDigitCode());
                  setSecondsLeft(60);
                }}
                aria-label="Refresh QR code"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>

        {/* 1B. Section PDFs (Multiple PDFs: Open, Upload More & Remove directly inside this Section page) */}
        {!isDoctor && (
          <section
            className="rounded-[18px] p-3.5 space-y-2.5"
            style={{
              backgroundColor: 'var(--bg-card)',
              border:
                activeSectionPdfs.length > 0
                  ? '1.5px solid var(--border-tan)'
                  : '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <FileText className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                    Section {activeSession.number} PDFs
                  </h3>
                  <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate tabular-nums">
                    {activeSectionPdfs.length === 0
                      ? 'No PDFs uploaded yet'
                      : `${activeSectionPdfs.length} ${activeSectionPdfs.length === 1 ? 'file' : 'files'} attached`}
                  </p>
                </div>
              </div>

              <label
                className="h-8 px-3 rounded-[10px] inline-flex items-center gap-1.5 text-[11px] font-sans font-bold cursor-pointer shrink-0 transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Add PDF</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleUploadSectionPdfs(
                        activeSession.number,
                        activeSession.title,
                        e.target.files
                      );
                    }
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            </div>

            {activeSectionPdfs.length > 0 ? (
              <div className="space-y-2">
                {activeSectionPdfs.map((pdf) => (
                  <div
                    key={pdf.id}
                    className="rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPdf({
                          sectionNumber: activeSession.number,
                          ...pdf,
                        })
                      }
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {pdf.fileName}
                        </p>
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                          {pdf.fileSize}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPdf({
                            sectionNumber: activeSession.number,
                            ...pdf,
                          })
                        }
                        className="h-8 px-2.5 rounded-[9px] text-[11px] font-sans font-bold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-tan)',
                        }}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSectionPdf(activeSession.number, pdf)}
                        aria-label={`Remove ${pdf.fileName}`}
                        className="w-8 h-8 rounded-[9px] inline-flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: 'var(--status-danger-bg)',
                          color: 'var(--status-danger-text)',
                          border: '1px solid var(--status-danger-border)',
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <label
                className="w-full h-10 px-3.5 rounded-[11px] inline-flex items-center justify-center gap-2 text-[12px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  color: 'var(--text-primary)',
                  border: '1px dashed var(--border-tan)',
                }}
              >
                <Upload className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                <span>Upload Section {activeSession.number} PDFs</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleUploadSectionPdfs(
                        activeSession.number,
                        activeSession.title,
                        e.target.files
                      );
                    }
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            )}
          </section>
        )}

        {/* 2. Section Quiz Bar (Attach or Remove Quiz — unlocks Quiz score column for EVERY student!) */}
        <section
          className="rounded-[18px] p-3.5 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: primaryQuiz ? '1.5px solid var(--border-tan)' : '1px solid var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileQuestion className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
              <div className="min-w-0">
                <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                  {primaryQuiz ? primaryQuiz.title : `Section ${activeSession.number} Quiz`}
                </h3>
                {primaryQuiz && (
                  <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                    Max /{primaryQuiz.maxScore} · {primaryQuiz.duration}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {primaryQuiz && onDeleteQuiz && (
                <button
                  type="button"
                  onClick={handleRemoveSessionQuiz}
                  className="h-8 px-2.5 rounded-[10px] inline-flex items-center gap-1 text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    color: 'var(--status-danger-text)',
                    border: '1px solid var(--status-danger-border)',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Quiz
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowQuizForm((prev) => !prev)}
                className="h-8 px-3 rounded-[10px] inline-flex items-center gap-1 text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-card-secondary)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                {showQuizForm ? 'Close' : primaryQuiz ? 'New' : 'Add Quiz'}
              </button>
            </div>
          </div>

          {showQuizForm && (
            <form onSubmit={handleCreateSessionQuiz} className="space-y-2 pt-1">
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder={`Quiz title (e.g. Quiz — ${activeSession.title})`}
                className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={quizDuration}
                  onChange={(e) => setQuizDuration(e.target.value)}
                  placeholder="20 min"
                  className="h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={quizMaxScore}
                  onChange={(e) => setQuizMaxScore(e.target.value)}
                  placeholder="Max (10)"
                  className="h-9 rounded-[10px] px-3 text-[12px] font-sans text-[var(--text-primary)] tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />
              </div>
              <button
                type="submit"
                className="w-full h-9 rounded-[10px] text-[12px] font-sans font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                Activate Quiz for All Students
              </button>
            </form>
          )}
        </section>

        {/* 3. Summary Bar + All Present + Add Student From Any Group */}
        <div
          className="rounded-[16px] p-3 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5 text-[11.5px] font-sans tabular-nums">
              <span className="font-bold text-[var(--status-text)]">
                {activeStats.present} P
              </span>
              <span className="font-semibold text-[#D97706]">{activeStats.late} L</span>
              <span className="font-semibold text-[var(--status-danger-text)]">
                {activeStats.absent} A
              </span>
              {activeStats.totalBonusCount > 0 && (
                <span className="font-semibold text-[var(--text-accent)]">
                  · {activeStats.totalBonusCount} Bonus
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowAddStudentPanel((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: showAddStudentPanel
                    ? 'var(--btn-primary-bg)'
                    : 'var(--bg-card-secondary)',
                  color: showAddStudentPanel
                    ? 'var(--btn-primary-text)'
                    : 'var(--text-primary)',
                }}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Student
              </button>

              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <CheckCheck className="w-3.5 h-3.5" />
                All P
              </button>
            </div>
          </div>

          {/* Search & Add ANY UEC Student (from other groups) into THIS Session */}
          {showAddStudentPanel && (
            <div
              className="rounded-[14px] p-3 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-tan)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-sans font-bold text-[var(--text-primary)]">
                  Add Student to {sessionKind} {activeSession.number} (Group {selectedGroup})
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddStudentPanel(false)}
                  aria-label="Close add student search"
                  className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div
                className="rounded-[11px] px-3 h-10 flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                <input
                  type="text"
                  value={addStudentQuery}
                  onChange={(e) => setAddStudentQuery(e.target.value)}
                  placeholder="Search any student name or ID (e.g. 26100477)..."
                  className="w-full bg-transparent text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 max-h-[190px] overflow-y-auto">
                {addStudentMatches.length === 0 ? (
                  <p className="text-[11.5px] font-sans text-[var(--text-secondary)] text-center py-2">
                    No other students found
                  </p>
                ) : (
                  addStudentMatches.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-[11px] px-2.5 py-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {st.name}
                        </p>
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                          ID {st.universityId} · Group {st.group}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddGuestStudent(st)}
                        className="h-7 px-2.5 rounded-[8px] text-[11px] font-sans font-bold cursor-pointer shrink-0 inline-flex items-center gap-1"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Filter Current Session Roster */}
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
            value={rosterSearch}
            onChange={(e) => setRosterSearch(e.target.value)}
            placeholder={`Filter ${sessionRoster.length} students in this session...`}
            className="w-full bg-transparent text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
          />
        </div>

        {/* 4. Full Per-Student Roster Rows (Attendance + Quiz Grade + Bonus) */}
        <div className="space-y-2">
          {filteredRoster.length === 0 ? (
            <div
              className="rounded-[16px] p-5 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                No students match &ldquo;{rosterSearch.trim()}&rdquo;
              </p>
              {rosterSearch && (
                <button
                  type="button"
                  onClick={() => setRosterSearch('')}
                  className="px-3 py-1.5 rounded-[10px] text-[11.5px] font-sans font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card-secondary)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          ) : (
            filteredRoster.map((student) => {
              const mark = draftMarks[student.id] || 'present';
              const isPrimary = isPrimaryStudentId(student.universityId);
              const isGuest = guestIdSet.has(student.id);
              const quizVal =
                primaryQuiz !== null
                  ? (draftQuizScores[student.id] ?? primaryQuiz.maxScore)
                  : null;
              const bonusVal = draftBonusScores[student.id] ?? 0;

              return (
                <div
                  key={student.id}
                  className="rounded-[16px] p-3 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border:
                      isGuest || isPrimary
                        ? '1.5px solid var(--border-tan)'
                        : '1px solid var(--border-color)',
                  }}
                >
                  {/* Row Top: Name + ID + Attendance Buttons */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                        <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {student.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-sans text-[var(--text-secondary)] tabular-nums mt-0.5 flex-wrap">
                        <span>ID {student.universityId}</span>
                        <span aria-hidden="true">·</span>
                        <span>Group {student.group}</span>
                        {isGuest && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[var(--text-accent)]">Guest</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSetMark(student.id, 'present')}
                        aria-label={`Mark ${student.name} present`}
                        className="px-2.5 py-1.5 rounded-[9px] text-[11px] font-sans font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        style={{
                          backgroundColor: mark === 'present' ? '#0F8A7B' : 'var(--bg-subcard)',
                          color: mark === 'present' ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                      >
                        <Check className="w-3 h-3" />P
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetMark(student.id, 'late')}
                        aria-label={`Mark ${student.name} late`}
                        className="px-2.5 py-1.5 rounded-[9px] text-[11px] font-sans font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        style={{
                          backgroundColor: mark === 'late' ? '#D97706' : 'var(--bg-subcard)',
                          color: mark === 'late' ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                      >
                        <Clock className="w-3 h-3" />L
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetMark(student.id, 'absent')}
                        aria-label={`Mark ${student.name} absent`}
                        className="px-2.5 py-1.5 rounded-[9px] text-[11px] font-sans font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        style={{
                          backgroundColor: mark === 'absent' ? '#DC2626' : 'var(--bg-subcard)',
                          color: mark === 'absent' ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                      >
                        <X className="w-3 h-3" />A
                      </button>
                      {isGuest && (
                        <button
                          type="button"
                          onClick={() => handleRemoveGuestStudent(student.id)}
                          aria-label={`Remove guest ${student.name}`}
                          className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--status-danger-text)] cursor-pointer"
                          style={{ backgroundColor: 'var(--status-danger-bg)' }}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Row Bottom: Per-Student Quiz Grade (when Quiz active) + Per-Student Bonus */}
                  <div
                    className="pt-2 border-t flex items-center justify-between gap-2 flex-wrap"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    {/* Quiz Grade Input (visible for EVERY student when section has a Quiz) */}
                    {primaryQuiz && quizVal !== null ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                          Quiz
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={primaryQuiz.maxScore}
                          step={0.5}
                          value={quizVal}
                          onChange={(e) =>
                            handleSetQuizScore(
                              student.id,
                              Number(e.target.value),
                              primaryQuiz.maxScore
                            )
                          }
                          aria-label={`Quiz score for ${student.name}`}
                          className="w-14 h-8 rounded-[8px] px-1.5 text-center text-[12.5px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            border: '1px solid var(--border-color)',
                          }}
                        />
                        <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                          /{primaryQuiz.maxScore}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] font-sans text-[var(--text-secondary)]">
                        No quiz
                      </span>
                    )}

                    {/* Per-Student Bonus Control */}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <Award className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                      <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                        Bonus
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustBonus(student.id, -0.5)}
                        disabled={bonusVal <= 0}
                        aria-label={`Decrease bonus for ${student.name}`}
                        className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--text-primary)] cursor-pointer disabled:opacity-35"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span
                        className="min-w-[34px] text-center text-[12px] font-sans font-extrabold tabular-nums"
                        style={{
                          color: bonusVal > 0 ? 'var(--status-text)' : 'var(--text-secondary)',
                        }}
                      >
                        +{bonusVal}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustBonus(student.id, 0.5)}
                        disabled={bonusVal >= 5}
                        aria-label={`Increase bonus for ${student.name}`}
                        className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[var(--text-primary)] cursor-pointer disabled:opacity-35"
                        style={{
                          backgroundColor: 'var(--bg-card-secondary)',
                          border: '1px solid var(--border-tan)',
                        }}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 5. Prominent Save Session Button */}
        <button
          type="button"
          onClick={handleSaveSession}
          className="w-full h-12 rounded-[14px] inline-flex items-center justify-center gap-2 text-[13.5px] font-sans font-bold cursor-pointer shadow-md transition-opacity hover:opacity-95"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-text)',
          }}
        >
          <Save className="w-4 h-4" />
          {hasUnsavedChanges
            ? `Save ${sessionKind} ${activeSession.number} · Group ${selectedGroup}`
            : savedSnapshot
              ? `Saved (${savedSnapshot.savedAt}) — Save Again`
              : `Save ${sessionKind} ${activeSession.number} · Group ${selectedGroup}`}
        </button>

        {/* In-App Section PDF Viewer Modal */}
        {previewPdf && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewPdf.fileName}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3"
            onClick={() => setPreviewPdf(null)}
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
                  <p className="text-[10.5px] font-sans font-bold text-[var(--text-accent)]">
                    {member.courseCode} · Section {previewPdf.sectionNumber} PDF
                  </p>
                  <h3 className="text-[14px] font-serif font-bold text-[var(--text-primary)] truncate">
                    {previewPdf.fileName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewPdf(null)}
                  aria-label="Close PDF preview"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3">
                {previewPdf.objectUrl && previewPdf.isPdf ? (
                  <iframe
                    src={previewPdf.objectUrl}
                    title={previewPdf.fileName}
                    className="w-full h-[52dvh] rounded-[12px] bg-white border border-[var(--border-color)]"
                  />
                ) : (
                  <div
                    className="rounded-[14px] p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-sans font-bold text-[var(--text-primary)]">
                        <FileText className="w-4 h-4 text-[var(--text-accent)]" />
                        {previewPdf.title}
                      </span>
                      <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums shrink-0">
                        {previewPdf.fileSize}
                      </span>
                    </div>
                    <p className="text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed">
                      {previewPdf.summary}
                    </p>
                    {previewPdf.keyPoints.length > 0 && (
                      <ul className="space-y-1.5 pt-1 border-t border-[var(--border-color)]">
                        {previewPdf.keyPoints.map((pt, idx) => (
                          <li
                            key={idx}
                            className="text-[12px] font-sans text-[var(--text-primary)] flex items-start gap-2"
                          >
                            <span className="text-[var(--text-accent)] font-bold">·</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {previewPdf.objectUrl && (
                  <a
                    href={previewPdf.objectUrl}
                    download={previewPdf.fileName}
                    className="w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <FileText className="w-4 h-4" />
                    Download {previewPdf.fileName}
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
  // MAIN HUB: Group Selector First -> 14 Sections (No Timetable for TA!)
  // =========================================================================
  const savedCountForGroup = sessions.filter((s) =>
    Boolean(sessionStore[getSessionKey(selectedGroup, s.number)])
  ).length;

  return (
    <div className="space-y-4">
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

      {/* Only Doctor gets Timetable toggle; TA goes directly to Group -> 14 Sections */}
      {isDoctor && (
        <div
          className="p-1 rounded-[14px] grid grid-cols-2 gap-1"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('sessions')}
            className="py-2 px-3 rounded-[10px] text-[12px] font-sans font-semibold transition-all cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: viewMode === 'sessions' ? 'var(--pill-active-bg)' : 'transparent',
              color: viewMode === 'sessions' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
            }}
          >
            14 {pluralLabel}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timetable')}
            className="py-2 px-3 rounded-[10px] text-[12px] font-sans font-semibold transition-all cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: viewMode === 'timetable' ? 'var(--pill-active-bg)' : 'transparent',
              color: viewMode === 'timetable' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
            }}
          >
            Timetable
          </button>
        </div>
      )}

      {isDoctor && viewMode === 'timetable' ? (
        <FacultyScheduleView
          member={member}
          schedulesByGroup={schedulesByGroup}
          selectedGroup={selectedGroup}
          onSelectGroup={onSelectGroup}
          onOpenAttendanceForGroup={handleOpenSessionFromSchedule}
        />
      ) : !isDoctor && !taGroupSelected ? (
        /* TA STEP 1: Choose from 3 Square Group Cards */
        <div className="space-y-4">
          <div className="px-0.5">
            <h2 className="text-[17px] font-serif font-bold text-[var(--text-primary)]">
              My Groups
            </h2>
            <p className="text-[12px] font-sans text-[var(--text-secondary)] mt-0.5">
              {member.courseCode} · {availableGroups.length} Assigned Groups
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {availableGroups.map((grp) => {
              const studentCount = FACULTY_STUDENTS_BY_GROUP[grp]?.length ?? 0;
              let savedCount = 0;
              for (let n = 1; n <= 14; n += 1) {
                if (sessionStore[getSessionKey(grp, n)]) savedCount += 1;
              }
              const isSelected = grp === selectedGroup;

              return (
                <button
                  key={grp}
                  type="button"
                  onClick={() => {
                    onSelectGroup(grp);
                    setTaGroupSelected(true);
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
                    {studentCount}
                  </span>
                  <span className="text-[10px] font-sans font-medium text-[var(--text-secondary)] tabular-nums">
                    {savedCount}/14 Saved
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* TA uses single top header Back arrow; Doctor keeps All-Groups Strip */}
          {!isDoctor ? (
            !registerBackHandler ? (
              <button
                type="button"
                onClick={() => setTaGroupSelected(false)}
                className="inline-flex items-center gap-1.5 text-[12px] font-sans font-semibold text-[var(--text-accent)] cursor-pointer min-h-[36px] pr-2"
              >
                <ArrowLeft className="w-4 h-4" />
                My Groups ({availableGroups.length})
              </button>
            ) : null
          ) : (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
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
                      border: active
                        ? '1px solid transparent'
                        : '1px solid var(--pill-inactive-border)',
                    }}
                  >
                    Group {grp}
                  </button>
                );
              })}
            </div>
          )}

          {/* Group Summary Row */}
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[15.5px] font-serif font-bold text-[var(--text-primary)]">
              Group {selectedGroup} · 14 {pluralLabel}
            </h2>
            <span className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
              {groupStudents.length} Students · {savedCountForGroup} Saved
            </span>
          </div>

          {/* Step 2: 14-Session List for Selected Group */}
          <div className="space-y-2">
            {sessions.map((slot) => {
              const sessionQuizzes = quizzesBySession.get(slot.number) ?? [];
              const saved = sessionStore[getSessionKey(selectedGroup, slot.number)];
              const hasRecordedMarks = slot.defaultStatus !== 'upcoming' || Boolean(saved);
              const sectionPdfs = !isDoctor ? getSectionPdfs(slot.number) : [];

              const totalInSession = groupStudents.length + (saved?.guestStudentIds.length ?? 0);
              let presentCount = 0;
              if (hasRecordedMarks) {
                const marks =
                  saved?.marks ?? buildDefaultMarksForSession(selectedGroup, slot.number);
                for (const st of groupStudents) {
                  const m = marks[st.id] || 'present';
                  if (m === 'present' || m === 'late') presentCount += 1;
                }
                if (saved) {
                  for (const gid of saved.guestStudentIds) {
                    const m = marks[gid] || 'present';
                    if (m === 'present' || m === 'late') presentCount += 1;
                  }
                }
              }

              const isCurrent = slot.defaultStatus === 'current';

              return (
                <button
                  key={slot.number}
                  type="button"
                  onClick={() => handleOpenSession(slot.number)}
                  className="w-full text-left rounded-[16px] px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer transition-opacity hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: saved
                      ? '1.5px solid var(--status-border)'
                      : isCurrent
                        ? '1.5px solid var(--border-tan)'
                        : '1px solid var(--border-color)',
                    boxShadow: isCurrent ? 'var(--shadow-card)' : undefined,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-[11px] flex items-center justify-center text-[12px] font-sans font-extrabold tabular-nums shrink-0"
                      style={{
                        backgroundColor: saved
                          ? 'var(--status-bg)'
                          : isCurrent
                            ? 'var(--btn-primary-bg)'
                            : slot.defaultStatus === 'completed'
                              ? 'var(--status-bg)'
                              : 'var(--bg-subcard)',
                        color: saved
                          ? 'var(--status-text)'
                          : isCurrent
                            ? 'var(--btn-primary-text)'
                            : slot.defaultStatus === 'completed'
                              ? 'var(--status-text)'
                              : 'var(--text-secondary)',
                      }}
                    >
                      {String(slot.number).padStart(2, '0')}
                    </span>

                    <div className="min-w-0">
                      <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                        {sessionKind} {slot.number} · {slot.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] font-sans text-[var(--text-secondary)] mt-0.5 tabular-nums flex-wrap">
                        <span>
                          {hasRecordedMarks
                            ? `${presentCount}/${totalInSession} Present`
                            : 'Upcoming'}
                        </span>
                        {saved && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[var(--status-text)]">
                              Saved {saved.savedAt}
                            </span>
                          </>
                        )}
                        {saved && saved.guestStudentIds.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--text-accent)]">
                              +{saved.guestStudentIds.length} Guest
                            </span>
                          </>
                        )}
                        {sessionQuizzes.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--text-accent)]">
                              Quiz
                            </span>
                          </>
                        )}
                        {sectionPdfs.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--text-accent)]">
                              {sectionPdfs.length === 1 ? 'PDF' : `${sectionPdfs.length} PDFs`}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});
