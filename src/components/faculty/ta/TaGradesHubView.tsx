import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  AssignmentItem,
  CourseExtras,
  CourseQuizItem,
} from '../../../data/campusData';
import {
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  isPrimaryStudentId,
} from '../../../data/facultyGroupsData';
import type { CourseScoreBreakdown, GpaCourseRow } from '../../../data/gpaData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import { clampScore } from '../../../utils/safeValidation';
import { FacultyGradesView } from '../FacultyGradesView';

export type TaGradesMode = 'gradebook' | 'assignments' | 'quizzes';

interface TaGradesHubViewProps {
  member: FacultyMemberProfile;
  initialMode?: TaGradesMode;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  courseExtras?: CourseExtras;
  studentGpaCourses: GpaCourseRow[];
  onUpdateStudentCourseGrade: (
    courseCode: string,
    scores: CourseScoreBreakdown,
    feedback: string
  ) => void;
  studentAssignments: AssignmentItem[];
  onCreateAssignment: (assignment: AssignmentItem) => void;
  onGradeAssignment: (assignmentId: string, score: string, feedback: string) => void;
  onAddQuiz: (courseCode: string, quiz: CourseQuizItem) => void;
  onDeleteQuiz?: (courseCode: string, quizId: string) => void;
  onGradeQuiz: (courseCode: string, quizId: string, score: number) => void;
  onSyncPrimaryStudentBonus?: (courseCode: string, bonusPoints: number, note?: string) => void;
  syncedHwScoresByStudentId?: Record<string, number>;
}

export const TaGradesHubView = memo(function TaGradesHubView({
  member,
  initialMode = 'gradebook',
  selectedGroup,
  onSelectGroup,
  courseExtras,
  studentGpaCourses,
  onUpdateStudentCourseGrade,
  studentAssignments,
  onCreateAssignment,
  onGradeAssignment,
  onAddQuiz,
  onDeleteQuiz,
  onGradeQuiz,
  onSyncPrimaryStudentBonus,
  syncedHwScoresByStudentId,
}: TaGradesHubViewProps) {
  const [mode, setMode] = useState<TaGradesMode>(initialMode);
  const [toast, setToast] = useState<string | null>(null);
  const toastRef = useRef<number | null>(null);

  // Quizzes state
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizTopic, setQuizTopic] = useState('');
  const [quizDate, setQuizDate] = useState('Dec 16, 2026 · 11:30 AM');
  const [quizDuration, setQuizDuration] = useState('20 min');
  const [expandedQuizId, setExpandedQuizId] = useState<string | null>(null);
  const [groupQuizScores, setGroupQuizScores] = useState<Record<string, number>>({});
  const [groupQuizBonuses, setGroupQuizBonuses] = useState<Record<string, number>>({});

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    return () => {
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    };
  }, []);

  const quizzes = courseExtras?.quizzes ?? [];
  const groupStudents = useMemo(
    () => FACULTY_STUDENTS_BY_GROUP[selectedGroup] || [],
    [selectedGroup]
  );

  const triggerToast = (msg: string) => {
    setToast(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => {
      setToast(null);
      toastRef.current = null;
    }, 3200);
  };

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim()) return;

    const newQuiz: CourseQuizItem = {
      id: `qz-${Date.now()}`,
      title: quizTitle.trim(),
      topic: quizTopic.trim() || `${member.courseTitle} — Section Assessment`,
      date: quizDate.trim() || 'Next Section',
      duration: quizDuration.trim() || '20 min',
      status: 'Upcoming',
      maxScore: 10,
      fileName: `${member.courseCode}_Quiz_Revision.pdf`,
    };

    onAddQuiz(member.courseCode, newQuiz);
    setQuizTitle('');
    setQuizTopic('');
    setShowQuizForm(false);
    setExpandedQuizId(newQuiz.id);
    triggerToast(`Created "${newQuiz.title}"`);
  };

  const getQuizScoreForStudent = (qz: CourseQuizItem, studentId: string, univId: string) => {
    const key = `${qz.id}-${studentId}`;
    if (groupQuizScores[key] !== undefined) return groupQuizScores[key];
    if (isPrimaryStudentId(univId) && qz.score !== undefined) return qz.score;
    const seed = Number(studentId.replace(/\D/g, '')) || 2;
    return Math.min(qz.maxScore, Math.max(5, qz.maxScore - 3 + (seed % 4)));
  };

  const handleSaveGroupQuiz = (qz: CourseQuizItem) => {
    const primaryInGroup = groupStudents.find((s) => isPrimaryStudentId(s.universityId));
    if (primaryInGroup) {
      const score = getQuizScoreForStudent(qz, primaryInGroup.id, primaryInGroup.universityId);
      const bonus = groupQuizBonuses[`${qz.id}-${primaryInGroup.id}`] ?? 0;
      onGradeQuiz(member.courseCode, qz.id, score);
      if (onSyncPrimaryStudentBonus && bonus > 0) {
        onSyncPrimaryStudentBonus(
          member.courseCode,
          bonus,
          `+${bonus} bonus on ${qz.title} (Group ${selectedGroup})`
        );
      }
      triggerToast(`Saved Group ${selectedGroup} Quiz & synced to Student Portal`);
    } else {
      triggerToast(`Saved "${qz.title}" for Group ${selectedGroup} (${groupStudents.length} students)`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Unified 3-Way Grading Switcher */}
      <div
        className="p-1 rounded-[14px] grid grid-cols-3 gap-1"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
        }}
      >
        {(
          [
            { id: 'gradebook', label: 'Gradebook' },
            { id: 'assignments', label: `Tasks (${studentAssignments.length})` },
            { id: 'quizzes', label: `Quizzes (${quizzes.length})` },
          ] as const
        ).map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className="py-2 px-2 rounded-[10px] text-[11.5px] font-sans font-semibold transition-all cursor-pointer whitespace-nowrap"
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

      {mode === 'gradebook' || mode === 'assignments' ? (
        <FacultyGradesView
          member={member}
          controlledSection={mode}
          hideModeSwitcher
          selectedGroup={selectedGroup}
          onSelectGroup={onSelectGroup}
          studentGpaCourses={studentGpaCourses}
          onUpdateStudentCourseGrade={onUpdateStudentCourseGrade}
          studentAssignments={studentAssignments}
          onCreateAssignment={onCreateAssignment}
          onGradeAssignment={onGradeAssignment}
          onSyncPrimaryStudentBonus={onSyncPrimaryStudentBonus}
          syncedHwScoresByStudentId={syncedHwScoresByStudentId}
        />
      ) : (
        <div className="space-y-3.5">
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

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15.5px] font-serif font-bold text-[var(--text-primary)]">
              Group {selectedGroup} Quizzes
            </h2>
            <button
              type="button"
              onClick={() => setShowQuizForm((prev) => !prev)}
              className="h-9 px-3 rounded-[11px] inline-flex items-center gap-1.5 text-[11.5px] font-sans font-semibold cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              {showQuizForm ? 'Close' : 'New Quiz'}
            </button>
          </div>

          {showQuizForm && (
            <form
              onSubmit={handleCreateQuiz}
              className="rounded-[18px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-tan)',
              }}
            >
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Quiz title..."
                className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <input
                type="text"
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                placeholder="Covered topics..."
                className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                }}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={quizDate}
                  onChange={(e) => setQuizDate(e.target.value)}
                  placeholder="Date & Time"
                  className="h-10 rounded-[11px] px-3 text-[12px] font-sans text-[var(--text-primary)] focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />
                <input
                  type="text"
                  value={quizDuration}
                  onChange={(e) => setQuizDuration(e.target.value)}
                  placeholder="20 min"
                  className="h-10 rounded-[11px] px-3 text-[12px] font-sans text-[var(--text-primary)] focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                  }}
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-[11px] text-[12.5px] font-sans font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                Create Quiz
              </button>
            </form>
          )}

          {quizzes.length === 0 ? (
            <div
              className="rounded-[16px] p-6 text-center"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                No quizzes scheduled yet
              </p>
            </div>
          ) : (
            quizzes.map((qz) => {
              const isExpanded = expandedQuizId === qz.id;
              return (
                <article
                  key={qz.id}
                  className="rounded-[16px] overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="p-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedQuizId(isExpanded ? null : qz.id)}
                      className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                          {qz.status} · {qz.date} · {qz.duration}
                        </p>
                        <h3 className="text-[14px] font-sans font-bold text-[var(--text-primary)] mt-0.5 truncate">
                          {qz.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11.5px] font-sans font-bold text-[var(--text-secondary)] tabular-nums">
                          {groupStudents.length}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-[var(--text-secondary)]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--text-secondary)]" />
                        )}
                      </div>
                    </button>

                    {onDeleteQuiz && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteQuiz(member.courseCode, qz.id);
                          if (expandedQuizId === qz.id) setExpandedQuizId(null);
                          triggerToast(`Removed "${qz.title}"`);
                        }}
                        aria-label={`Remove ${qz.title}`}
                        className="h-8 px-2.5 rounded-[9px] inline-flex items-center gap-1 text-[11px] font-sans font-semibold cursor-pointer shrink-0"
                        style={{
                          backgroundColor: 'var(--status-danger-bg)',
                          color: 'var(--status-danger-text)',
                          border: '1px solid var(--status-danger-border)',
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div
                      className="p-3.5 space-y-2 border-t"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--bg-subcard)',
                      }}
                    >
                      {groupStudents.map((st) => {
                        const key = `${qz.id}-${st.id}`;
                        const score = getQuizScoreForStudent(qz, st.id, st.universityId);
                        const bonus = groupQuizBonuses[key] ?? 0;

                        return (
                          <div
                            key={st.id}
                            className="rounded-[12px] p-2.5 flex items-center justify-between gap-2"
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
                                ID {st.universityId}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  max={qz.maxScore}
                                  step={0.5}
                                  value={score}
                                  onChange={(e) =>
                                    setGroupQuizScores((prev) => ({
                                      ...prev,
                                      [key]: clampScore(Number(e.target.value), 0, qz.maxScore),
                                    }))
                                  }
                                  aria-label={`Quiz score for ${st.name}`}
                                  className="w-12 h-8 rounded-[8px] px-1 text-center text-[12px] font-sans font-bold text-[var(--text-primary)] tabular-nums focus:outline-none"
                                  style={{
                                    backgroundColor: 'var(--bg-input)',
                                    border: '1px solid var(--border-color)',
                                  }}
                                />
                                <span className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                                  /{qz.maxScore}
                                </span>
                              </div>

                              <div className="flex items-center gap-0.5">
                                <Award className="w-3 h-3 text-[var(--text-accent)]" />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGroupQuizBonuses((prev) => ({
                                      ...prev,
                                      [key]: Math.max(
                                        0,
                                        Math.round(((prev[key] ?? 0) - 0.5) * 2) / 2
                                      ),
                                    }))
                                  }
                                  disabled={bonus <= 0}
                                  aria-label={`Decrease bonus for ${st.name}`}
                                  className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-primary)] cursor-pointer disabled:opacity-35"
                                  style={{ backgroundColor: 'var(--bg-subcard)' }}
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="min-w-[22px] text-center text-[10.5px] font-sans font-bold text-[var(--status-text)] tabular-nums">
                                  +{bonus}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGroupQuizBonuses((prev) => ({
                                      ...prev,
                                      [key]: Math.min(
                                        5,
                                        Math.round(((prev[key] ?? 0) + 0.5) * 2) / 2
                                      ),
                                    }))
                                  }
                                  disabled={bonus >= 5}
                                  aria-label={`Increase bonus for ${st.name}`}
                                  className="w-6 h-6 rounded flex items-center justify-center text-[var(--text-primary)] cursor-pointer disabled:opacity-35"
                                  style={{ backgroundColor: 'var(--bg-card-secondary)' }}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => handleSaveGroupQuiz(qz)}
                        className="w-full h-10 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-[12.5px] font-sans font-bold cursor-pointer mt-1"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        <Save className="w-4 h-4" />
                        Save Group {selectedGroup} Quiz Scores
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
});
