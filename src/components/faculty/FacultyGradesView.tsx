import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Minus,
  Plus,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';
import type { AssignmentItem } from '../../data/campusData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  isPrimaryStudentId,
} from '../../data/facultyGroupsData';
import {
  computeTotalScore,
  CourseScoreBreakdown,
  GpaCourseRow,
  scoreToLetterGrade,
} from '../../data/gpaData';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { clampScore, sanitizePlainText } from '../../utils/safeValidation';

interface FacultyGradesViewProps {
  member: FacultyMemberProfile;
  initialSection?: 'gradebook' | 'assignments';
  controlledSection?: 'gradebook' | 'assignments';
  hideModeSwitcher?: boolean;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  studentGpaCourses: GpaCourseRow[];
  onUpdateStudentCourseGrade: (
    courseCode: string,
    scores: CourseScoreBreakdown,
    feedback: string
  ) => void;
  studentAssignments: AssignmentItem[];
  onCreateAssignment?: (assignment: AssignmentItem) => void;
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  onSyncPrimaryStudentBonus?: (courseCode: string, bonusPoints: number, note?: string) => void;
  syncedHwScoresByStudentId?: Record<string, number>;
}

const SCORE_FIELDS: {
  key: keyof CourseScoreBreakdown;
  label: string;
  max: number;
  doctorOnly?: boolean;
  step?: number;
}[] = [
  { key: 'quiz', label: 'Quiz', max: 10, step: 0.5 },
  { key: 'attendance', label: 'Attendance', max: 10, step: 1 },
  { key: 'cw', label: 'Coursework', max: 10, step: 0.5 },
  { key: 'hw', label: 'HW / Labs', max: 10, step: 0.5 },
  { key: 'bonus', label: 'Bonus', max: 5, step: 0.5 },
  { key: 'midterm', label: 'Midterm', max: 20, doctorOnly: true, step: 0.5 },
  { key: 'finalExam', label: 'Final Exam', max: 40, doctorOnly: true, step: 0.5 },
];

function defaultScoresForStudent(seed: number): CourseScoreBreakdown {
  return {
    quiz: 7 + (seed % 4),
    attendance: 8 + (seed % 3),
    cw: 7 + ((seed + 1) % 4),
    hw: 7 + ((seed + 2) % 4),
    bonus: seed % 5 === 0 ? 1 : 0,
    midterm: 14 + (seed % 6),
    finalExam: 29 + ((seed * 3) % 10),
  };
}

export const FacultyGradesView = memo(function FacultyGradesView({
  member,
  initialSection = 'gradebook',
  controlledSection,
  hideModeSwitcher = false,
  selectedGroup,
  onSelectGroup,
  studentGpaCourses,
  onUpdateStudentCourseGrade,
  studentAssignments,
  onCreateAssignment,
  onGradeAssignment,
  onSyncPrimaryStudentBonus,
  syncedHwScoresByStudentId,
}: FacultyGradesViewProps) {
  const isDoctor = member.role === 'Doctor';
  const [localSection, setLocalSection] = useState<'gradebook' | 'assignments'>(initialSection);
  const section = controlledSection ?? localSection;
  const setSection = setLocalSection;
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 150);
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Create New Assignment form state
  const [showNewAssignmentForm, setShowNewAssignmentForm] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('Due Dec 18 · 11:59 PM');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const submitCooldownRef = useRef<number | null>(null);

  // Selected assignment for full-group grading
  const [activeAssignmentId, setActiveAssignmentId] = useState<string>(
    () => studentAssignments[0]?.id ?? ''
  );

  // Per-assignment per-student marks: key = `${assignmentId}-${studentId}`
  const [groupAssignmentScores, setGroupAssignmentScores] = useState<Record<string, number>>({});
  const [groupAssignmentBonuses, setGroupAssignmentBonuses] = useState<Record<string, number>>({});
  const [groupAssignmentNotes, setGroupAssignmentNotes] = useState<Record<string, string>>({});

  const showToast = useCallback((msg: string) => {
    setSavedToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSavedToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (submitCooldownRef.current !== null) window.clearTimeout(submitCooldownRef.current);
    };
  }, []);

  // Keep activeAssignmentId valid
  useEffect(() => {
    if (
      studentAssignments.length > 0 &&
      !studentAssignments.some((a) => a.id === activeAssignmentId)
    ) {
      setActiveAssignmentId(studentAssignments[0].id);
    }
  }, [studentAssignments, activeAssignmentId]);

  // Local overrides for all students in all groups (ID 26100477 also live-syncs to studentGpaCourses)
  const [localScores, setLocalScores] = useState<
    Record<string, { scores: CourseScoreBreakdown; feedback: string }>
  >({});

  // Draft values for whichever student card is expanded
  const [draftScores, setDraftScores] = useState<CourseScoreBreakdown | null>(null);
  const [draftFeedback, setDraftFeedback] = useState<string>('');

  const handleCreateTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeTitle = sanitizePlainText(newTaskTitle, 120);
    if (!onCreateAssignment || !safeTitle || isSubmittingTask) return;
    setIsSubmittingTask(true);
    const safeDeadline = sanitizePlainText(newTaskDeadline, 80);
    const safeDesc = sanitizePlainText(newTaskDesc, 400);
    const slug = safeTitle.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 24);
    const created: AssignmentItem = {
      id: `asg-${Date.now()}`,
      courseCode: member.courseCode,
      title: safeTitle,
      dueDate: safeDeadline || 'Due Next Week',
      deadline: safeDeadline || 'Dec 18, 2026',
      fileName: `${member.courseCode}_${slug || 'Task'}_Sheet.pdf`,
      fileSize: '420 KB',
      status: 'Pending',
      description:
        safeDesc ||
        `Assigned by ${member.name} for ${member.courseTitle}. Upload your PDF solution before the deadline.`,
    };
    onCreateAssignment(created);
    setActiveAssignmentId(created.id);
    setNewTaskTitle('');
    setNewTaskDesc('');
    setShowNewAssignmentForm(false);
    showToast(`Published "${created.title}" to Student Assignments`);
    submitCooldownRef.current = window.setTimeout(() => {
      setIsSubmittingTask(false);
      submitCooldownRef.current = null;
    }, 450);
  };

  const syncedPrimaryCourse = useMemo(
    () =>
      studentGpaCourses.find((c) => c.code === member.courseCode) || studentGpaCourses[0],
    [studentGpaCourses, member.courseCode]
  );

  const groupStudents = useMemo(
    () => FACULTY_STUDENTS_BY_GROUP[selectedGroup] || [],
    [selectedGroup]
  );

  const filteredStudents = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return groupStudents;
    return groupStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.universityId.toLowerCase().includes(q) ||
        (isPrimaryStudentId(s.universityId) && ('shady waleed'.includes(q) || q === '477'))
    );
  }, [groupStudents, debouncedSearch]);

  const getStudentRecord = useCallback(
    (studentId: string, universityId: string) => {
      if (isPrimaryStudentId(universityId) && syncedPrimaryCourse) {
        return {
          scores: { bonus: 0, ...syncedPrimaryCourse.scores },
          feedback: syncedPrimaryCourse.feedback || '',
        };
      }
      const syncedHw = syncedHwScoresByStudentId?.[studentId];
      if (localScores[studentId]) {
        const rec = localScores[studentId];
        return syncedHw !== undefined
          ? { ...rec, scores: { ...rec.scores, hw: syncedHw } }
          : rec;
      }
      const seed = Number(studentId.replace(/\D/g, '')) || 3;
      const baseScores = defaultScoresForStudent(seed);
      return {
        scores: syncedHw !== undefined ? { ...baseScores, hw: syncedHw } : baseScores,
        feedback: 'Steady performance in section labs and weekly sheets.',
      };
    },
    [syncedPrimaryCourse, localScores, syncedHwScoresByStudentId]
  );

  const visibleScoreFields = useMemo(
    () => (isDoctor ? SCORE_FIELDS : SCORE_FIELDS.filter((f) => !f.doctorOnly)),
    [isDoctor]
  );

  const groupSummary = useMemo(() => {
    let totalSum = 0;
    let bonusAwarded = 0;
    for (const st of groupStudents) {
      const rec = getStudentRecord(st.id, st.universityId);
      const cwSubtotal =
        rec.scores.quiz + rec.scores.attendance + rec.scores.cw + rec.scores.hw + (rec.scores.bonus ?? 0);
      totalSum += isDoctor ? computeTotalScore(rec.scores) : Math.min(45, cwSubtotal);
      if ((rec.scores.bonus ?? 0) > 0) bonusAwarded += 1;
    }
    const avg = groupStudents.length > 0 ? (totalSum / groupStudents.length).toFixed(1) : '0';
    return { avg, bonusAwarded };
  }, [groupStudents, getStudentRecord, isDoctor]);

  const handleExpandStudent = (studentId: string, universityId: string) => {
    if (expandedStudentId === studentId) {
      setExpandedStudentId(null);
      setDraftScores(null);
      return;
    }
    const rec = getStudentRecord(studentId, universityId);
    setExpandedStudentId(studentId);
    setDraftScores({ ...rec.scores });
    setDraftFeedback(rec.feedback);
  };

  const handleSaveStudentGrade = (studentId: string, universityId: string, displayName: string) => {
    if (!draftScores) return;
    const safeFeedback = sanitizePlainText(draftFeedback, 300);

    if (isPrimaryStudentId(universityId)) {
      onUpdateStudentCourseGrade(member.courseCode, draftScores, safeFeedback);
    } else {
      setLocalScores((prev) => ({
        ...prev,
        [studentId]: { scores: { ...draftScores }, feedback: safeFeedback },
      }));
    }

    showToast(
      isPrimaryStudentId(universityId)
        ? `Saved & synced live to ${displayName}'s Student GPA (${member.courseCode})`
        : `Saved ${member.courseCode} grades for ${displayName}`
    );
  };

  const activeAssignment = useMemo(
    () => studentAssignments.find((a) => a.id === activeAssignmentId) || studentAssignments[0],
    [studentAssignments, activeAssignmentId]
  );

  const getStudentAssignmentScore = (assignment: AssignmentItem, studentId: string, univId: string) => {
    const key = `${assignment.id}-${studentId}`;
    if (groupAssignmentScores[key] !== undefined) return groupAssignmentScores[key];
    if (isPrimaryStudentId(univId) && assignment.score) {
      const parsed = Number.parseFloat(assignment.score);
      if (!Number.isNaN(parsed)) return clampScore(parsed, 0, 10);
    }
    const seed = Number(studentId.replace(/\D/g, '')) || 2;
    return 7 + (seed % 4);
  };

  const handleSaveGroupAssignmentGrades = () => {
    if (!activeAssignment) return;
    const primaryInGroup = groupStudents.find((s) => isPrimaryStudentId(s.universityId));

    // Also update local HW + Bonus for all students in this group
    setLocalScores((prev) => {
      const next = { ...prev };
      for (const st of groupStudents) {
        if (isPrimaryStudentId(st.universityId)) continue;
        const rec = getStudentRecord(st.id, st.universityId);
        const key = `${activeAssignment.id}-${st.id}`;
        const hwVal = getStudentAssignmentScore(activeAssignment, st.id, st.universityId);
        const bonusVal = groupAssignmentBonuses[key] ?? rec.scores.bonus ?? 0;
        next[st.id] = {
          scores: { ...rec.scores, hw: Math.round(hwVal), bonus: bonusVal },
          feedback: groupAssignmentNotes[key] || rec.feedback,
        };
      }
      return next;
    });

    if (primaryInGroup) {
      const key = `${activeAssignment.id}-${primaryInGroup.id}`;
      const scoreNum = getStudentAssignmentScore(
        activeAssignment,
        primaryInGroup.id,
        primaryInGroup.universityId
      );
      const bonusNum = groupAssignmentBonuses[key] ?? 0;
      const note = sanitizePlainText(
        groupAssignmentNotes[key] ??
          activeAssignment.feedback ??
          'Graded with full section roster.',
        240
      );
      onGradeAssignment(activeAssignment.id, `${scoreNum}/10`, note);
      if (onSyncPrimaryStudentBonus && bonusNum > 0) {
        onSyncPrimaryStudentBonus(
          activeAssignment.courseCode,
          bonusNum,
          `+${bonusNum} bonus on "${activeAssignment.title}"`
        );
      }
      showToast(
        `Saved Group ${selectedGroup} (${groupStudents.length} students) · Synced to Student Portal`
      );
    } else {
      showToast(`Saved "${activeAssignment.title}" for Group ${selectedGroup} (${groupStudents.length} students)`);
    }
  };

  return (
    <div className="space-y-4">
      {savedToast && (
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
          <span>{savedToast}</span>
        </div>
      )}

      {/* Mode Switcher: Full Group Gradebook vs Group Assignments */}
      {!hideModeSwitcher && (
        <div
          className="p-1 rounded-[14px] grid grid-cols-2 gap-1"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => setSection('gradebook')}
            className="py-2 px-3 rounded-[10px] text-[12px] font-sans font-semibold transition-all cursor-pointer"
            style={{
              backgroundColor: section === 'gradebook' ? 'var(--pill-active-bg)' : 'transparent',
              color: section === 'gradebook' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
            }}
          >
            {isDoctor ? 'Full Gradebook (/100)' : 'Group Grades (/40 + Bonus)'}
          </button>
          <button
            type="button"
            onClick={() => setSection('assignments')}
            className="py-2 px-3 rounded-[10px] text-[12px] font-sans font-semibold transition-all cursor-pointer"
            style={{
              backgroundColor: section === 'assignments' ? 'var(--pill-active-bg)' : 'transparent',
              color:
                section === 'assignments' ? 'var(--pill-active-text)' : 'var(--text-secondary)',
            }}
          >
            Assignments ({studentAssignments.length})
          </button>
        </div>
      )}

      {/* Group Selector Strip (Doctor only; TA selects group once from Home/Sections) */}
      {isDoctor && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {FACULTY_GROUPS.map((grp) => {
            const active = grp === selectedGroup;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  onSelectGroup(grp);
                  setExpandedStudentId(null);
                }}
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

      {section === 'gradebook' ? (
        <>
          {/* Group Gradebook Summary Bar */}
          <div
            className="rounded-[15px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-sans tabular-nums"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <span className="font-bold text-[var(--text-primary)]">
              Group {selectedGroup} · {groupStudents.length} Students
            </span>
            <span className="text-[var(--text-secondary)]">
              Avg {groupSummary.avg}/{isDoctor ? '100' : '40'} · {groupSummary.bonusAwarded} Bonus
            </span>
          </div>

          {/* Search Bar */}
          <div
            className="rounded-[14px] px-3.5 h-11 flex items-center gap-2.5"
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
              placeholder={`Search Group ${selectedGroup} student or ID...`}
              className="w-full bg-transparent text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
            />
          </div>

          {/* Full Group Student Grade Cards */}
          <div className="space-y-2.5">
            {filteredStudents.length === 0 && (
              <div
                className="rounded-[18px] p-5 text-center space-y-2"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                  No students match &ldquo;{searchQuery.trim()}&rdquo;
                </p>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-3 py-1.5 rounded-[10px] text-[11.5px] font-sans font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-card-secondary)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Clear search
                  </button>
                )}
              </div>
            )}

            {filteredStudents.map((student) => {
              const isPrimary = isPrimaryStudentId(student.universityId);
              const isOpen = expandedStudentId === student.id;
              const record = getStudentRecord(student.id, student.universityId);
              const activeScores = isOpen && draftScores ? draftScores : record.scores;
              const fullTotal = computeTotalScore(activeScores);
              const taSubtotal = Math.min(
                45,
                Math.round(
                  (activeScores.quiz +
                    activeScores.attendance +
                    activeScores.cw +
                    activeScores.hw +
                    (activeScores.bonus ?? 0)) *
                    10
                ) / 10
              );
              const letter = scoreToLetterGrade(fullTotal);
              const bonusVal = activeScores.bonus ?? 0;

              return (
                <div
                  key={student.id}
                  className="rounded-[18px] overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: isPrimary
                      ? '1.5px solid var(--border-tan)'
                      : '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleExpandStudent(student.id, student.universityId)}
                    className="w-full p-3.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {student.name}
                        </h3>
                        {isPrimary && (
                          <Sparkles className="w-3.5 h-3.5 text-[var(--status-text)] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums mt-0.5">
                        ID {student.universityId} · Q {activeScores.quiz} · Att{' '}
                        {activeScores.attendance} · CW {activeScores.cw} · HW {activeScores.hw}
                        {bonusVal > 0 ? ` · +${bonusVal}B` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right tabular-nums">
                        <p className="text-[15px] font-sans font-extrabold text-[var(--text-primary)] leading-none">
                          {isDoctor ? fullTotal : taSubtotal}
                          <span className="text-[10.5px] font-semibold text-[var(--text-secondary)]">
                            /{isDoctor ? '100' : '40'}
                          </span>
                        </p>
                        <span className="text-[10.5px] font-sans font-bold text-[var(--text-accent)]">
                          {isDoctor ? `Grade ${letter}` : bonusVal > 0 ? `+${bonusVal} Bonus` : 'Coursework'}
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[var(--text-secondary)]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[var(--text-secondary)]" />
                      )}
                    </div>
                  </button>

                  {isOpen && draftScores && (
                    <div
                      className="px-3.5 pb-3.5 pt-3 space-y-3 border-t"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--bg-subcard)',
                      }}
                    >
                      <div className="grid grid-cols-2 gap-2">
                        {visibleScoreFields.map((field) => (
                          <label
                            key={field.key}
                            className="rounded-[12px] p-2.5 flex flex-col gap-1"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              border:
                                field.key === 'bonus'
                                  ? '1px solid var(--border-tan)'
                                  : '1px solid var(--border-color)',
                            }}
                          >
                            <div className="flex items-center justify-between text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                              <span>{field.label}</span>
                              <span className="tabular-nums">
                                {field.key === 'bonus' ? `+/${field.max}` : `/${field.max}`}
                              </span>
                            </div>
                            <input
                              type="number"
                              min={0}
                              max={field.max}
                              step={field.step ?? 1}
                              value={draftScores[field.key] ?? 0}
                              onChange={(e) => {
                                const clamped = clampScore(Number(e.target.value), 0, field.max);
                                setDraftScores((prev) =>
                                  prev ? { ...prev, [field.key]: clamped } : prev
                                );
                              }}
                              className="w-full rounded-[8px] px-2.5 py-1.5 text-[14px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#DFD0B8]"
                              style={{
                                backgroundColor: 'var(--bg-input)',
                                border: '1px solid var(--border-color)',
                              }}
                            />
                          </label>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={draftFeedback}
                        onChange={(e) => setDraftFeedback(e.target.value)}
                        placeholder="Feedback note..."
                        className="w-full rounded-[12px] p-2.5 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                        }}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleSaveStudentGrade(student.id, student.universityId, student.name)
                        }
                        className="w-full h-10 rounded-[12px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-95"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        <Save className="w-4 h-4" />
                        Save Grade
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Full-Group Assignment Grading (ALL students in the selected Group, not 1 student!) */
        <div className="space-y-3">
          {onCreateAssignment && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-serif font-bold text-[var(--text-primary)]">
                  Group {selectedGroup} Assignments
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNewAssignmentForm((p) => !p)}
                  className="h-9 px-3 rounded-[11px] inline-flex items-center gap-1.5 text-[11.5px] font-sans font-semibold cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showNewAssignmentForm ? 'Close' : 'Post Task'}
                </button>
              </div>

              {showNewAssignmentForm && (
                <form
                  onSubmit={handleCreateTaskSubmit}
                  className="rounded-[18px] p-4 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-tan)',
                  }}
                >
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder={`New ${member.courseCode} task title...`}
                    className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  />
                  <input
                    type="text"
                    value={newTaskDeadline}
                    onChange={(e) => setNewTaskDeadline(e.target.value)}
                    placeholder="Deadline"
                    className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  />
                  <textarea
                    rows={2}
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    placeholder="Task details..."
                    className="w-full rounded-[11px] p-2.5 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingTask || !newTaskTitle.trim()}
                    className="w-full h-10 rounded-[11px] text-[12.5px] font-sans font-semibold cursor-pointer disabled:opacity-55"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    {isSubmittingTask ? 'Publishing...' : 'Publish Task'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Assignment Selector Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {studentAssignments.map((asg) => {
              const active = activeAssignment?.id === asg.id;
              return (
                <button
                  key={asg.id}
                  type="button"
                  onClick={() => setActiveAssignmentId(asg.id)}
                  className="px-3 py-2 rounded-[12px] text-[11.5px] font-sans font-semibold shrink-0 cursor-pointer max-w-[200px] truncate"
                  style={{
                    backgroundColor: active ? 'var(--pill-active-bg)' : 'var(--bg-card)',
                    color: active ? 'var(--pill-active-text)' : 'var(--text-primary)',
                    border: active ? '1px solid transparent' : '1px solid var(--border-color)',
                  }}
                >
                  {asg.courseCode} · {asg.title}
                </button>
              );
            })}
          </div>

          {activeAssignment && (
            <div className="space-y-2.5">
              {/* Active Assignment Header Card */}
              <div
                className="rounded-[16px] p-3.5 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-tan)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                    {activeAssignment.courseCode} · Group {selectedGroup}
                  </p>
                  <h4 className="text-[14px] font-sans font-bold text-[var(--text-primary)] truncate">
                    {activeAssignment.title}
                  </h4>
                </div>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] shrink-0 tabular-nums">
                  {groupStudents.length} Students
                </span>
              </div>

              {/* All Students in Selected Group for This Assignment */}
              {groupStudents.map((st) => {
                const key = `${activeAssignment.id}-${st.id}`;
                const isPrimary = isPrimaryStudentId(st.universityId);
                const scoreVal = getStudentAssignmentScore(activeAssignment, st.id, st.universityId);
                const bonusVal = groupAssignmentBonuses[key] ?? 0;
                const submittedFile =
                  isPrimary && activeAssignment.submittedFileName
                    ? activeAssignment.submittedFileName
                    : `${st.universityId}_${activeAssignment.courseCode}.pdf`;

                return (
                  <div
                    key={st.id}
                    className="rounded-[16px] p-3 space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: isPrimary
                        ? '1.5px solid var(--border-tan)'
                        : '1px solid var(--border-color)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {st.name}
                        </p>
                        <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums truncate inline-flex items-center gap-1">
                          <FileText className="w-3 h-3 shrink-0" />
                          {submittedFile}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.5}
                          value={scoreVal}
                          onChange={(e) =>
                            setGroupAssignmentScores((prev) => ({
                              ...prev,
                              [key]: clampScore(Number(e.target.value), 0, 10),
                            }))
                          }
                          aria-label={`Assignment score for ${st.name}`}
                          className="w-14 h-8 rounded-[8px] px-1.5 text-center text-[12.5px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            border: '1px solid var(--border-color)',
                          }}
                        />
                        <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                          /10
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t border-[var(--border-color)]">
                      <input
                        type="text"
                        value={groupAssignmentNotes[key] ?? ''}
                        onChange={(e) =>
                          setGroupAssignmentNotes((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        placeholder="Note..."
                        className="flex-1 h-8 rounded-[8px] px-2.5 text-[11.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                        }}
                      />

                      <div className="flex items-center gap-1 shrink-0">
                        <Award className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                        <button
                          type="button"
                          onClick={() =>
                            setGroupAssignmentBonuses((prev) => ({
                              ...prev,
                              [key]: Math.max(0, Math.round(((prev[key] ?? 0) - 0.5) * 2) / 2),
                            }))
                          }
                          disabled={bonusVal <= 0}
                          aria-label={`Decrease bonus for ${st.name}`}
                          className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-primary)] cursor-pointer disabled:opacity-35"
                          style={{
                            backgroundColor: 'var(--bg-subcard)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="min-w-[26px] text-center text-[11px] font-sans font-bold text-[var(--status-text)] tabular-nums">
                          +{bonusVal}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setGroupAssignmentBonuses((prev) => ({
                              ...prev,
                              [key]: Math.min(5, Math.round(((prev[key] ?? 0) + 0.5) * 2) / 2),
                            }))
                          }
                          disabled={bonusVal >= 5}
                          aria-label={`Increase bonus for ${st.name}`}
                          className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-primary)] cursor-pointer disabled:opacity-35"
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
              })}

              {/* Save Entire Group Assignment Grades */}
              <button
                type="button"
                onClick={handleSaveGroupAssignmentGrades}
                className="w-full h-11 rounded-[13px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-bold cursor-pointer shadow-sm"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <Save className="w-4 h-4" />
                Save Group {selectedGroup} Grades
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
