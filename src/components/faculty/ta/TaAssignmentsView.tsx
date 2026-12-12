import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Plus,
  Save,
  Search,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import type { AssignmentItem } from '../../../data/campusData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  FacultyStudent,
  isPrimaryStudentId,
} from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';

export interface StudentTaskGradeEntry {
  studentId?: string;
  score?: string;
  feedback?: string;
}

interface TaAssignmentsViewProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  studentAssignments: AssignmentItem[];
  onCreateAssignment: (assignment: AssignmentItem) => void;
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  studentTaskGrades: Record<string, StudentTaskGradeEntry>;
  onSaveStudentTaskGrade: (studentId: string, assignmentId: string, score: string, feedback: string) => void;
  onOpenGradesPage: () => void;
  resetToken?: number;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

type AssignmentsMode = 'grade' | 'add';

function getStudentNumericSeed(student: FacultyStudent): number {
  return Number(student.id.replace(/\D/g, '')) || Number(student.universityId.slice(-3)) || 7;
}

function formatFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

function resolveStudentSubmission(
  student: FacultyStudent,
  task: AssignmentItem,
  taskIdx: number,
  sharedGrades: Record<string, StudentTaskGradeEntry>
) {
  const overrideKey = `${student.id}-${task.id}`;
  const override = sharedGrades[overrideKey];
  const isPrimary = isPrimaryStudentId(student.universityId);
  const seed = getStudentNumericSeed(student);
  const shortFirstName = student.name.split(' ')[0] || 'Student';

  if (isPrimary) {
    const submitted = task.status === 'Submitted';
    return {
      submitted,
      fileName: submitted
        ? task.submittedFileName ??
          `${task.courseCode}_Task${taskIdx + 1}_${shortFirstName}_${student.universityId}.pdf`
        : undefined,
      fileSize: submitted ? task.submittedFileSize ?? '1.4 MB' : undefined,
      submittedAt: submitted ? 'Submitted on time' : undefined,
      score: override?.score ?? task.score,
      feedback: override?.feedback ?? task.feedback,
      isLivePrimary: true,
    };
  }

  const submitted = (seed + taskIdx) % 3 !== 0;
  const isDefaultGraded = submitted && taskIdx === 0;
  const defaultScore = isDefaultGraded ? `${Math.min(10, 7 + ((seed + taskIdx) % 4))}/10` : undefined;

  return {
    submitted,
    fileName: submitted
      ? `${task.courseCode}_Task${taskIdx + 1}_${shortFirstName}_${student.universityId}.pdf`
      : undefined,
    fileSize: submitted ? `${(0.9 + ((seed + taskIdx) % 14) * 0.15).toFixed(1)} MB` : undefined,
    submittedAt: submitted
      ? taskIdx % 2 === 0
        ? 'Submitted 1 day early'
        : 'Submitted on time'
      : undefined,
    score: override?.score ?? defaultScore,
    feedback:
      override?.feedback ??
      (isDefaultGraded ? 'Clear structure and solid solution steps.' : undefined),
    isLivePrimary: false,
  };
}

export const TaAssignmentsView = memo(function TaAssignmentsView({
  member,
  selectedGroup,
  onSelectGroup,
  studentAssignments,
  onCreateAssignment,
  onGradeAssignment,
  studentTaskGrades,
  onSaveStudentTaskGrade,
  onOpenGradesPage,
  resetToken,
  registerBackHandler,
}: TaAssignmentsViewProps) {
  const availableGroups: FacultyGroupCode[] = useMemo(
    () => (member.assignedGroups?.length ? member.assignedGroups : FACULTY_GROUPS.slice(0, 3)),
    [member.assignedGroups]
  );

  // Mode: Grade Assignments OR Add Assignment
  const [mode, setMode] = useState<AssignmentsMode>('grade');

  // Grading drill-down: Assignment List -> 3 Square Group Cards -> Group Students Grading
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [groupChosenForTask, setGroupChosenForTask] = useState<boolean>(false);

  const prevResetTokenRef = useRef<number | undefined>(resetToken);
  const prevCourseCodeRef = useRef<string>(member.courseCode);

  // Add Assignment Form state
  const [newTitle, setNewTitle] = useState('');
  const [newDeadline, setNewDeadline] = useState('Dec 22, 2026 · 11:59 PM');
  const [sendToAllGroups, setSendToAllGroups] = useState<boolean>(true);
  const [selectedTargetGroups, setSelectedTargetGroups] = useState<FacultyGroupCode[]>(() =>
    member.assignedGroups?.length ? [member.assignedGroups[0]] : [selectedGroup]
  );
  const [newDescription, setNewDescription] = useState('');
  const [attachedSheet, setAttachedSheet] = useState<{ name: string; size: string } | null>(null);

  // Grading Search & Draft inputs
  const [studentSearch, setStudentSearch] = useState('');
  const debouncedStudentSearch = useDebouncedValue(studentSearch, 140);
  const [draftInputs, setDraftInputs] = useState<Record<string, { score: string; feedback: string }>>(
    {}
  );

  // In-app submission preview modal
  const [previewSubmission, setPreviewSubmission] = useState<{
    studentName: string;
    taskTitle: string;
    fileName: string;
    fileSize: string;
    submittedAt: string;
    description: string;
  } | null>(null);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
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

  // Reset when Assignments tab is re-tapped
  useEffect(() => {
    if (prevResetTokenRef.current === resetToken) return;
    prevResetTokenRef.current = resetToken;
    if (!resetToken) return;
    setMode('grade');
    setActiveTaskId(null);
    setGroupChosenForTask(false);
    setStudentSearch('');
  }, [resetToken]);

  // Reset on course change
  useEffect(() => {
    if (prevCourseCodeRef.current === member.courseCode) return;
    prevCourseCodeRef.current = member.courseCode;
    setMode('grade');
    setActiveTaskId(null);
    setGroupChosenForTask(false);
    setStudentSearch('');
    setSendToAllGroups(true);
    setSelectedTargetGroups(availableGroups.length > 0 ? [availableGroups[0]] : [selectedGroup]);
  }, [member.courseCode, availableGroups, selectedGroup]);

  // Step-by-step back navigation for the single top header Back arrow
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (previewSubmission) {
        setPreviewSubmission(null);
        return true;
      }
      if (mode === 'grade' && activeTaskId !== null && groupChosenForTask) {
        setGroupChosenForTask(false);
        setStudentSearch('');
        return true;
      }
      if (mode === 'grade' && activeTaskId !== null) {
        setActiveTaskId(null);
        return true;
      }
      if (mode === 'add') {
        setMode('grade');
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [registerBackHandler, previewSubmission, mode, activeTaskId, groupChosenForTask]);

  const courseAssignments = useMemo(() => {
    const exact = studentAssignments.filter((a) => a.courseCode === member.courseCode);
    return exact.length > 0 ? exact : studentAssignments;
  }, [studentAssignments, member.courseCode]);

  const activeTaskIndex = useMemo(
    () => (activeTaskId ? courseAssignments.findIndex((a) => a.id === activeTaskId) : -1),
    [courseAssignments, activeTaskId]
  );
  const activeTask = activeTaskIndex >= 0 ? courseAssignments[activeTaskIndex] : null;

  const groupStudents = useMemo(
    () => FACULTY_STUDENTS_BY_GROUP[selectedGroup] ?? [],
    [selectedGroup]
  );

  const filteredGroupStudents = useMemo(() => {
    const q = debouncedStudentSearch.trim().toLowerCase();
    if (!q) return groupStudents;
    return groupStudents.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.universityId.toLowerCase().includes(q) ||
        (isPrimaryStudentId(st.universityId) && ('shady waleed'.includes(q) || q === '477'))
    );
  }, [groupStudents, debouncedStudentSearch]);

  const getGroupsForTask = useCallback(
    (task: AssignmentItem): FacultyGroupCode[] => {
      if (!task.targetGroups || task.targetGroups.length === 0) return availableGroups;
      const matched = availableGroups.filter((grp) => task.targetGroups?.includes(grp));
      return matched.length > 0 ? matched : availableGroups;
    },
    [availableGroups]
  );

  const toggleTargetGroup = (grp: FacultyGroupCode) => {
    setSendToAllGroups(false);
    setSelectedTargetGroups((prev) => {
      const exists = prev.includes(grp);
      if (exists) {
        if (prev.length <= 1) return prev;
        return prev.filter((g) => g !== grp);
      }
      const next = [...prev, grp];
      if (availableGroups.every((g) => next.includes(g))) {
        setSendToAllGroups(true);
      }
      return next;
    });
  };

  const handlePublishAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const resolvedTargetGroups: FacultyGroupCode[] = sendToAllGroups
      ? [...availableGroups]
      : selectedTargetGroups.length > 0
        ? selectedTargetGroups
        : [availableGroups[0] ?? selectedGroup];

    const safeSlug = newTitle
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .slice(0, 28);

    const created: AssignmentItem = {
      id: `asgn-${Date.now()}`,
      courseCode: member.courseCode,
      title: newTitle.trim(),
      dueDate: newDeadline.trim() || 'Next Week',
      deadline: newDeadline.trim() || 'Next Week',
      fileName: attachedSheet?.name ?? `${member.courseCode}_${safeSlug || 'Assignment'}.pdf`,
      fileSize: attachedSheet?.size ?? '1.1 MB',
      status: 'Pending',
      description:
        newDescription.trim() ||
        `Assignment for ${member.courseTitle} (${member.courseCode}).`,
      targetGroups: resolvedTargetGroups,
    };

    onCreateAssignment(created);
    setNewTitle('');
    setNewDescription('');
    setAttachedSheet(null);
    setSendToAllGroups(true);
    setSelectedTargetGroups(availableGroups.length > 0 ? [availableGroups[0]] : [selectedGroup]);
    setMode('grade');

    const targetLabel =
      resolvedTargetGroups.length >= availableGroups.length
        ? `All Groups (${availableGroups.join(', ')})`
        : resolvedTargetGroups.length === 1
          ? `Group ${resolvedTargetGroups[0]}`
          : `Groups ${resolvedTargetGroups.join(', ')}`;
    showToast(`Published "${created.title}" to ${targetLabel}`);
  };

  const getDraftFor = (student: FacultyStudent, task: AssignmentItem, existingScore?: string, existingFeedback?: string) => {
    const key = `${student.id}-${task.id}`;
    if (draftInputs[key]) return draftInputs[key];
    return {
      score: existingScore ?? '',
      feedback: existingFeedback ?? '',
    };
  };

  const updateDraftFor = (
    student: FacultyStudent,
    task: AssignmentItem,
    patch: Partial<{ score: string; feedback: string }>,
    existingScore?: string,
    existingFeedback?: string
  ) => {
    const key = `${student.id}-${task.id}`;
    const base = getDraftFor(student, task, existingScore, existingFeedback);
    setDraftInputs((prev) => ({
      ...prev,
      [key]: { ...base, ...patch },
    }));
  };

  const handleSaveOneStudentGrade = (
    student: FacultyStudent,
    task: AssignmentItem,
    scoreRaw: string,
    feedbackRaw: string
  ) => {
    const score = scoreRaw.trim();
    if (!score) {
      showToast(`Enter a grade for ${student.name} first`);
      return;
    }
    const feedback = feedbackRaw.trim() || 'Graded by TA.';
    onSaveStudentTaskGrade(student.id, task.id, score, feedback);

    if (isPrimaryStudentId(student.universityId)) {
      onGradeAssignment(task.id, score, feedback);
      showToast(`Saved ${score} for ${student.name} · Synced to Grades`);
    } else {
      showToast(`Saved ${score} for ${student.name}`);
    }
  };

  const handleSaveAllGroupGrades = (
    task: AssignmentItem,
    submittedRows: Array<{
      student: FacultyStudent;
      submission: ReturnType<typeof resolveStudentSubmission>;
    }>
  ) => {
    let savedCount = 0;
    let syncedPrimary = false;

    for (const { student, submission } of submittedRows) {
      const draft = getDraftFor(student, task, submission.score, submission.feedback);
      const score = draft.score.trim();
      if (!score) continue;
      const feedback = draft.feedback.trim() || 'Graded by TA.';
      onSaveStudentTaskGrade(student.id, task.id, score, feedback);
      if (isPrimaryStudentId(student.universityId)) {
        onGradeAssignment(task.id, score, feedback);
        syncedPrimary = true;
      }
      savedCount += 1;
    }

    if (savedCount === 0) {
      showToast('Enter at least one grade before saving');
      return;
    }

    showToast(
      syncedPrimary
        ? `Saved ${savedCount} grades for Group ${selectedGroup} · Synced to Grades`
        : `Saved ${savedCount} grades for Group ${selectedGroup}`
    );
  };

  // =========================================================================
  // STEP C (GRADING): GRADE STUDENTS FOR SELECTED ASSIGNMENT & GROUP
  // =========================================================================
  if (mode === 'grade' && activeTask !== null && groupChosenForTask) {
    const studentRows = filteredGroupStudents.map((student) => ({
      student,
      submission: resolveStudentSubmission(student, activeTask, activeTaskIndex, studentTaskGrades),
    }));
    const submittedRows = studentRows.filter((r) => r.submission.submitted);
    const missingRows = studentRows.filter((r) => !r.submission.submitted);
    const gradedCount = submittedRows.filter((r) => Boolean(r.submission.score)).length;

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

        {/* Selected Assignment + Group Header Card */}
        <section
          className="rounded-[18px] p-4 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1.5px solid var(--border-tan)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
              {member.courseCode} · Group {selectedGroup}
            </span>
            <button
              type="button"
              onClick={onOpenGradesPage}
              className="inline-flex items-center gap-1 text-[11px] font-sans font-bold text-[var(--text-accent)] cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Grades Page
            </button>
          </div>

          <h2 className="text-[15.5px] font-serif font-bold text-[var(--text-primary)] leading-snug">
            {activeTask.title}
          </h2>

          <div className="flex items-center justify-between gap-2 text-[11.5px] font-sans text-[var(--text-secondary)] tabular-nums">
            <span>Due {activeTask.dueDate}</span>
            <span className="font-bold text-[var(--status-text)]">
              {submittedRows.length}/{studentRows.length} Submitted · {gradedCount} Graded
            </span>
          </div>
        </section>

        {/* Search Students */}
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
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder={`Search Group ${selectedGroup} students...`}
            className="w-full bg-transparent text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
          />
          {studentSearch && (
            <button
              type="button"
              onClick={() => setStudentSearch('')}
              aria-label="Clear search"
              className="text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Submitted Students — Grade & Save */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[12px] font-sans font-bold uppercase tracking-wider text-[var(--status-text)] flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5" />
              Submitted ({submittedRows.length})
            </h3>
          </div>

          {submittedRows.length === 0 ? (
            <div
              className="rounded-[16px] p-5 text-center"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[12.5px] font-sans text-[var(--text-secondary)]">
                No matching submissions
              </p>
            </div>
          ) : (
            submittedRows.map(({ student, submission }) => {
              const draft = getDraftFor(student, activeTask, submission.score, submission.feedback);
              const isPrimary = isPrimaryStudentId(student.universityId);

              return (
                <div
                  key={student.id}
                  className="rounded-[16px] p-3.5 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: isPrimary
                      ? '1.5px solid var(--border-tan)'
                      : '1px solid var(--border-color)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          color: 'var(--text-accent)',
                        }}
                      >
                        <User className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {student.name}
                        </p>
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                          ID {student.universityId} · {submission.submittedAt}
                        </p>
                      </div>
                    </div>

                    {submission.score && (
                      <span className="text-[12px] font-sans font-extrabold text-[var(--status-text)] tabular-nums shrink-0">
                        {submission.score}
                      </span>
                    )}
                  </div>

                  {/* Student Uploaded File Strip */}
                  {submission.fileName && (
                    <div
                      className="rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                        <span className="text-[11px] font-sans font-semibold text-[var(--text-primary)] truncate">
                          {submission.fileName}
                        </span>
                        <span className="text-[10px] font-sans text-[var(--text-secondary)] tabular-nums shrink-0">
                          {submission.fileSize}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSubmission({
                            studentName: student.name,
                            taskTitle: activeTask.title,
                            fileName: submission.fileName!,
                            fileSize: submission.fileSize ?? '1.2 MB',
                            submittedAt: submission.submittedAt ?? 'Submitted',
                            description: activeTask.description,
                          })
                        }
                        className="h-7 px-2.5 rounded-[8px] text-[10.5px] font-sans font-bold cursor-pointer shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-tan)',
                        }}
                      >
                        Open
                      </button>
                    </div>
                  )}

                  {/* Inline Grade + Feedback + Save */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft.score}
                      onChange={(e) =>
                        updateDraftFor(
                          student,
                          activeTask,
                          { score: e.target.value },
                          submission.score,
                          submission.feedback
                        )
                      }
                      placeholder="9/10"
                      aria-label={`Grade for ${student.name}`}
                      className="w-20 h-9 rounded-[10px] px-2.5 text-center text-[12px] font-sans font-bold text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] tabular-nums focus:outline-none shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                      }}
                    />
                    <input
                      type="text"
                      value={draft.feedback}
                      onChange={(e) =>
                        updateDraftFor(
                          student,
                          activeTask,
                          { feedback: e.target.value },
                          submission.score,
                          submission.feedback
                        )
                      }
                      placeholder="Feedback note..."
                      aria-label={`Feedback for ${student.name}`}
                      className="flex-1 min-w-0 h-9 rounded-[10px] px-2.5 text-[12px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveOneStudentGrade(student, activeTask, draft.score, draft.feedback)
                      }
                      className="h-9 px-3 rounded-[10px] inline-flex items-center gap-1 text-[11.5px] font-sans font-bold cursor-pointer shrink-0"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {submittedRows.length > 0 && (
            <button
              type="button"
              onClick={() => handleSaveAllGroupGrades(activeTask, submittedRows)}
              className="w-full h-11 rounded-[13px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-bold cursor-pointer shadow-md"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              <Save className="w-4 h-4" />
              Save All Group {selectedGroup} Grades
            </button>
          )}
        </section>

        {/* Not Submitted Students */}
        {missingRows.length > 0 && (
          <section className="space-y-2 pt-1">
            <h3 className="px-1 text-[12px] font-sans font-bold uppercase tracking-wider text-[var(--status-danger-text)] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              Not Submitted ({missingRows.length})
            </h3>
            <div className="space-y-1.5">
              {missingRows.map(({ student }) => (
                <div
                  key={student.id}
                  className="rounded-[13px] px-3 py-2.5 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                      {student.name}
                    </p>
                    <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                      ID {student.universityId} · No file uploaded
                    </p>
                  </div>
                  <span className="text-[11px] font-sans font-extrabold text-[var(--status-danger-text)] shrink-0">
                    Missing
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* In-App Submission File Preview Modal */}
        {previewSubmission && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={previewSubmission.fileName}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3"
            onClick={() => setPreviewSubmission(null)}
          >
            <div
              className="w-full max-w-[400px] max-h-[80dvh] rounded-[22px] overflow-hidden flex flex-col shadow-2xl"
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
                    {previewSubmission.studentName} · Submission
                  </p>
                  <h3 className="text-[14px] font-serif font-bold text-[var(--text-primary)] truncate">
                    {previewSubmission.fileName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewSubmission(null)}
                  aria-label="Close preview"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto space-y-3">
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
                      {previewSubmission.taskTitle}
                    </span>
                    <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums shrink-0">
                      {previewSubmission.fileSize}
                    </span>
                  </div>
                  <p className="text-[11.5px] font-sans font-semibold text-[var(--status-text)]">
                    {previewSubmission.submittedAt}
                  </p>
                  <p className="text-[12.5px] font-sans text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-[var(--border-color)]">
                    {previewSubmission.description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STEP B (GRADING): CHOOSE FROM TARGETED SQUARE GROUP CARDS FOR THIS ASSIGNMENT
  // =========================================================================
  if (mode === 'grade' && activeTask !== null) {
    const taskGroups = getGroupsForTask(activeTask);
    const gridColsClass =
      taskGroups.length === 1
        ? 'grid-cols-1 max-w-[144px]'
        : taskGroups.length === 2
          ? 'grid-cols-2 max-w-[290px]'
          : 'grid-cols-3';

    return (
      <div className="space-y-4">
        <div
          className="rounded-[18px] p-4 space-y-1"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
            {member.courseCode} · Grading
          </p>
          <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
            {activeTask.title}
          </h2>
          <p className="text-[11.5px] font-sans text-[var(--text-secondary)]">
            {taskGroups.length === 1
              ? `Assigned to Group ${taskGroups[0]} · Tap to grade submissions`
              : `Select a group to grade submissions (${taskGroups.join(', ')})`}
          </p>
        </div>

        <div className={`grid ${gridColsClass} gap-3`}>
          {taskGroups.map((grp) => {
            const studentsInGrp = FACULTY_STUDENTS_BY_GROUP[grp] ?? [];
            const submittedInGrp = studentsInGrp.filter(
              (st) =>
                resolveStudentSubmission(st, activeTask, activeTaskIndex, studentTaskGrades)
                  .submitted
            ).length;
            const isSelected = grp === selectedGroup;

            return (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  onSelectGroup(grp);
                  setGroupChosenForTask(true);
                  setStudentSearch('');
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
                <span className="inline-flex items-center gap-1 text-[10.5px] font-sans font-semibold text-[var(--status-text)] tabular-nums mt-0.5">
                  <Users className="w-3 h-3 text-[var(--text-accent)]" />
                  {submittedInGrp}/{studentsInGrp.length}
                </span>
                <span className="text-[9.5px] font-sans font-medium text-[var(--text-secondary)]">
                  Submitted
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN HUB: 2-MODE SWITCHER (GRADE ASSIGNMENTS | ADD ASSIGNMENT)
  // =========================================================================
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

      {/* 2-Option Switcher: Grade Assignments | Add Assignment */}
      <div
        className="p-1 rounded-[14px] grid grid-cols-2 gap-1"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
        }}
      >
        <button
          type="button"
          onClick={() => setMode('grade')}
          className="py-2.5 px-3 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: mode === 'grade' ? 'var(--pill-active-bg)' : 'transparent',
            color: mode === 'grade' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
          }}
        >
          <ClipboardCheck className="w-4 h-4 shrink-0" />
          <span>Grade ({courseAssignments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('add')}
          className="py-2.5 px-3 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: mode === 'add' ? 'var(--pill-active-bg)' : 'transparent',
            color: mode === 'add' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
          }}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Assignment</span>
        </button>
      </div>

      {/* MODE 1: ADD ASSIGNMENT FORM */}
      {mode === 'add' ? (
        <form
          onSubmit={handlePublishAssignment}
          className="rounded-[18px] p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
              New Assignment
            </h2>
            <p className="text-[11.5px] font-sans text-[var(--text-secondary)] mt-0.5">
              {member.courseCode} ·{' '}
              {sendToAllGroups
                ? `Sends to all your groups (${availableGroups.join(', ')})`
                : selectedTargetGroups.length === 1
                  ? `Sends to Group ${selectedTargetGroups[0]}`
                  : `Sends to Groups ${selectedTargetGroups.join(', ')}`}
            </p>
          </div>

          {/* Target Groups Selector: All My Groups vs Specific Group(s) */}
          <div className="space-y-2">
            <label className="text-[11px] font-sans font-bold text-[var(--text-secondary)] block">
              Send To
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSendToAllGroups(true)}
                className="h-10 px-3 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: sendToAllGroups
                    ? 'var(--pill-active-bg)'
                    : 'var(--bg-subcard)',
                  color: sendToAllGroups ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                  border: sendToAllGroups
                    ? '1.5px solid var(--border-tan)'
                    : '1px solid var(--border-color)',
                }}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>All My Groups ({availableGroups.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSendToAllGroups(false);
                  if (selectedTargetGroups.length === 0) {
                    setSelectedTargetGroups([availableGroups[0] ?? selectedGroup]);
                  }
                }}
                className="h-10 px-3 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12px] font-sans font-bold cursor-pointer transition-all"
                style={{
                  backgroundColor: !sendToAllGroups
                    ? 'var(--pill-active-bg)'
                    : 'var(--bg-subcard)',
                  color: !sendToAllGroups ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                  border: !sendToAllGroups
                    ? '1.5px solid var(--border-tan)'
                    : '1px solid var(--border-color)',
                }}
              >
                <span>Specific Group</span>
              </button>
            </div>

            {!sendToAllGroups && (
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {availableGroups.map((grp) => {
                  const isPicked = selectedTargetGroups.includes(grp);
                  const studentCount = (FACULTY_STUDENTS_BY_GROUP[grp] ?? []).length;
                  return (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => toggleTargetGroup(grp)}
                      className="rounded-[12px] py-2.5 px-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all active:scale-[0.98]"
                      style={{
                        backgroundColor: isPicked ? 'var(--pill-active-bg)' : 'var(--bg-input)',
                        color: isPicked ? 'var(--pill-active-text)' : 'var(--text-primary)',
                        border: isPicked
                          ? '1.5px solid var(--border-tan)'
                          : '1px solid var(--border-color)',
                      }}
                    >
                      <span className="text-[13px] font-serif font-extrabold leading-tight">
                        Group {grp}
                      </span>
                      <span
                        className="text-[10px] font-sans font-medium tabular-nums"
                        style={{
                          color: isPicked ? 'var(--pill-active-text)' : 'var(--text-secondary)',
                          opacity: isPicked ? 0.9 : 1,
                        }}
                      >
                        {studentCount} students
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-sans font-bold text-[var(--text-secondary)]">
              Assignment Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Lab 5 — Pointers & Memory Sheet"
              className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
              }}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-sans font-bold text-[var(--text-secondary)]">
              Deadline
            </label>
            <input
              type="text"
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              placeholder="Dec 22, 2026 · 11:59 PM"
              className="w-full h-10 rounded-[11px] px-3 text-[12px] font-sans text-[var(--text-primary)] focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
              }}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-sans font-bold text-[var(--text-secondary)]">
              Instructions / Description
            </label>
            <textarea
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Write assignment requirements, deliverables, or submission instructions..."
              className="w-full rounded-[11px] px-3 py-2 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
              }}
            />
          </div>

          {/* Attach PDF / Sheet File */}
          <label
            className="w-full h-10 px-3.5 rounded-[11px] inline-flex items-center justify-center gap-2 text-[12px] font-sans font-bold cursor-pointer transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              color: 'var(--text-primary)',
              border: '1px dashed var(--border-tan)',
            }}
          >
            <Upload className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
            <span className="truncate">
              {attachedSheet
                ? `${attachedSheet.name} (${attachedSheet.size})`
                : 'Attach Assignment PDF / File (Optional)'}
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setAttachedSheet({ name: file.name, size: formatFileSize(file.size) });
                }
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>

          <button
            type="submit"
            className="w-full h-11 rounded-[12px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-bold cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
            }}
          >
            <Plus className="w-4 h-4" />
            {sendToAllGroups
              ? `Publish to All Groups (${availableGroups.length})`
              : selectedTargetGroups.length === 1
                ? `Publish to Group ${selectedTargetGroups[0]}`
                : `Publish to ${selectedTargetGroups.length} Groups (${selectedTargetGroups.join(', ')})`}
          </button>
        </form>
      ) : (
        /* MODE 2: GRADE ASSIGNMENTS LIST */
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
                Course Assignments
              </h2>
              <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                Tap an assignment to grade submissions (auto-syncs to Grades)
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenGradesPage}
              className="h-8 px-2.5 rounded-[9px] inline-flex items-center gap-1 text-[11px] font-sans font-bold cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-accent)',
                border: '1px solid var(--border-tan)',
              }}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Grades
            </button>
          </div>

          {courseAssignments.length === 0 ? (
            <div
              className="rounded-[16px] p-6 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                No assignments created yet
              </p>
              <button
                type="button"
                onClick={() => setMode('add')}
                className="h-9 px-4 rounded-[10px] text-[12px] font-sans font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                Add First Assignment
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {courseAssignments.map((task, idx) => {
                const taskGroups = getGroupsForTask(task);
                const targetGroupStudents = taskGroups.flatMap(
                  (grp) => FACULTY_STUDENTS_BY_GROUP[grp] ?? []
                );
                let submittedTotal = 0;
                let gradedTotal = 0;
                for (const st of targetGroupStudents) {
                  const sub = resolveStudentSubmission(st, task, idx, studentTaskGrades);
                  if (sub.submitted) submittedTotal += 1;
                  if (sub.score) gradedTotal += 1;
                }
                const targetLabel =
                  taskGroups.length >= availableGroups.length
                    ? 'All Groups'
                    : taskGroups.length === 1
                      ? `Group ${taskGroups[0]}`
                      : taskGroups.join(', ');

                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setActiveTaskId(task.id);
                      setGroupChosenForTask(false);
                    }}
                    className="w-full text-left rounded-[16px] p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-opacity hover:opacity-95"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          color: 'var(--text-accent)',
                        }}
                      >
                        <FileText className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {task.title}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[11px] font-sans text-[var(--text-secondary)] mt-0.5 tabular-nums flex-wrap">
                          <Calendar className="w-3 h-3 text-[var(--text-accent)] shrink-0" />
                          <span>Due {task.dueDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--text-accent)]">
                            {targetLabel}
                          </span>
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] font-sans mt-1 tabular-nums flex-wrap">
                          <span className="font-bold text-[var(--status-text)]">
                            {submittedTotal}/{targetGroupStudents.length} Submitted
                          </span>
                          <span aria-hidden="true" className="text-[var(--text-secondary)]">
                            ·
                          </span>
                          <span className="font-semibold text-[var(--text-accent)]">
                            {gradedTotal} Graded
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
