import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  MapPin,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  AssignmentItem,
  COURSE_ATTENDANCE,
  COURSE_EXTRAS_BY_CODE,
  CourseExtras,
  CourseQuizItem,
  CourseSectionMaterial,
  LECTURE_MATERIALS,
  LectureMaterial,
} from '../../data/campusData';
import { useTheme } from '../../context/ThemeContext';
import type { GpaCourseRow } from '../GpaCalculatorView';
import { AssignmentCard } from './AssignmentCard';
import { triggerClientFileDownload } from './fileUtils';
import { useAssignmentSubmission } from './useAssignmentSubmission';

interface CourseCardBannerConfig {
  imageSrc: string;
  mode: 'bg' | 'img';
  titleLines: string[];
  left?: string;
  width?: string;
  height?: string;
  maskFadeStart: string;
  maskFadeMid: string;
  maskFadeEnd: string;
}

const COURSE_CARD_BANNERS: Record<string, CourseCardBannerConfig> = {
  CIT014: {
    imageSrc: '/assets/aistudio/1796052416120_f832bb34.jpg',
    mode: 'bg',
    titleLines: ['Structure', 'Programming'],
    maskFadeStart: '33%',
    maskFadeMid: '42%',
    maskFadeEnd: '49%',
  },
  MAT111: {
    imageSrc: '/assets/aistudio/1796060283708_c8c55c50.jpg',
    mode: 'img',
    titleLines: ['Mathematics I'],
    left: '-4.6%',
    width: '111%',
    height: '112%',
    maskFadeStart: '33%',
    maskFadeMid: '42%',
    maskFadeEnd: '49%',
  },
  PHY211: {
    imageSrc: '/assets/aistudio/1796060336715_3c5fb35b.jpg',
    mode: 'img',
    titleLines: ['Physics II'],
    left: '-4.6%',
    width: '111%',
    height: '112%',
    maskFadeStart: '33%',
    maskFadeMid: '42%',
    maskFadeEnd: '49%',
  },
  UC1: {
    imageSrc: '/assets/aistudio/1796060547340_0e557417.jpg',
    mode: 'img',
    titleLines: ['Critical', 'Thinking'],
    left: '-2.2%',
    width: '111%',
    height: '112%',
    maskFadeStart: '33%',
    maskFadeMid: '42%',
    maskFadeEnd: '49%',
  },
  UC2: {
    imageSrc: '/assets/aistudio/1796060597527_b61410fe.jpg',
    mode: 'img',
    titleLines: ['Climate', 'Change'],
    left: '-4.6%',
    width: '111%',
    height: '112%',
    maskFadeStart: '33%',
    maskFadeMid: '42%',
    maskFadeEnd: '49%',
  },
};

export interface LecturesViewProps {
  assignments: AssignmentItem[];
  gpaCourses?: GpaCourseRow[];
  courseExtrasByCode?: Record<string, CourseExtras>;
  onSubmitAssignment: (
    id: string,
    fileInfo: { fileName: string; fileSize: string }
  ) => void;
  onBack: () => void;
  initialCourseCode?: string;
}

type CourseDetailSection =
  | 'lecture'
  | 'section'
  | 'assignment'
  | 'quizzes'
  | 'grade'
  | 'attendance';

interface PreviewSheetData {
  id: string;
  meta: string;
  title: string;
  heading: string;
  summary: string;
  keyPoints: string[];
  fileName: string;
  fileSub: string;
  onDownload: () => void;
}

const COURSE_SECTIONS_TABS = [
  { id: 'lecture', label: 'Lecture', icon: BookOpen },
  { id: 'section', label: 'Section', icon: Layers },
  { id: 'assignment', label: 'Assignment', icon: ClipboardList },
  { id: 'quizzes', label: 'Quizzes', icon: FileCheck2 },
  { id: 'grade', label: 'Grade', icon: Award },
  { id: 'attendance', label: 'Attendance', icon: UserCheck },
] as const;

export function LecturesView({
  assignments,
  gpaCourses,
  courseExtrasByCode,
  onSubmitAssignment,
  onBack,
  initialCourseCode,
}: LecturesViewProps) {
  const { isDark } = useTheme();
  const [selectedCourseCode, setSelectedCourseCode] = useState<string | null>(
    initialCourseCode && initialCourseCode !== 'All' ? initialCourseCode : null
  );
  const [activeSection, setActiveSection] = useState<CourseDetailSection>('lecture');
  const [previewDoc, setPreviewDoc] = useState<PreviewSheetData | null>(null);
  const [courseAssignmentFilter, setCourseAssignmentFilter] = useState<'Pending' | 'Submitted'>(
    () => {
      if (initialCourseCode && initialCourseCode !== 'All') {
        const hasPending = assignments.some(
          (a) => a.courseCode === initialCourseCode && a.status === 'Pending'
        );
        return hasPending ? 'Pending' : 'Submitted';
      }
      return 'Pending';
    }
  );

  const {
    downloadedId,
    selectedFiles,
    uploadErrors,
    editingSubmittedId,
    setEditingSubmittedId,
    markDownloaded,
    handleDownloadBrief: handleDownloadAssignmentBrief,
    handleFilePick,
    handleRemoveSelectedFile,
    handleCancelEditSubmitted,
    handleSubmit,
  } = useAssignmentSubmission({
    onSubmitAssignment,
    onSubmitted: () => setCourseAssignmentFilter('Submitted'),
  });

  useEffect(() => {
    if (initialCourseCode && initialCourseCode !== 'All') {
      setSelectedCourseCode(initialCourseCode);
      setActiveSection('lecture');
    } else {
      setSelectedCourseCode(null);
    }
  }, [initialCourseCode]);

  const selectedCourse = useMemo(
    () =>
      selectedCourseCode
        ? COURSE_ATTENDANCE.find((c) => c.code === selectedCourseCode) ?? null
        : null,
    [selectedCourseCode]
  );

  const courseLectures = useMemo(
    () =>
      selectedCourseCode
        ? LECTURE_MATERIALS.filter((m) => m.courseCode === selectedCourseCode)
        : [],
    [selectedCourseCode]
  );

  const courseAssignments = useMemo(
    () =>
      selectedCourseCode
        ? assignments.filter((a) => a.courseCode === selectedCourseCode)
        : [],
    [assignments, selectedCourseCode]
  );

  const filteredCourseAssignments = useMemo(
    () => courseAssignments.filter((a) => a.status === courseAssignmentFilter),
    [courseAssignments, courseAssignmentFilter]
  );

  const extrasMap = courseExtrasByCode ?? COURSE_EXTRAS_BY_CODE;
  const courseExtras = selectedCourseCode
    ? extrasMap[selectedCourseCode]
    : undefined;
  const courseSections = courseExtras?.sections ?? [];
  const courseQuizzes = courseExtras?.quizzes ?? [];

  const syncedGpaRow = useMemo(
    () =>
      selectedCourseCode
        ? gpaCourses?.find((c) => c.code === selectedCourseCode)
        : undefined,
    [gpaCourses, selectedCourseCode]
  );

  const courseGrade = syncedGpaRow
    ? {
        letter: syncedGpaRow.grade,
        ...syncedGpaRow.scores,
      }
    : courseExtras?.grade;

  const courseGradeTotal = courseGrade
    ? courseGrade.quiz +
      courseGrade.attendance +
      courseGrade.midterm +
      courseGrade.cw +
      courseGrade.hw +
      courseGrade.finalExam
    : 0;
  const courseAttendanceLog = courseExtras?.attendanceLog ?? [];
  const attendancePct =
    selectedCourse && selectedCourse.totalCount > 0
      ? Math.round((selectedCourse.attendedCount / selectedCourse.totalCount) * 100)
      : 0;

  const handleDownloadLecture = useCallback(
    (lec: LectureMaterial) => {
      const fileContent = [
        `UNIVERSITY OF EAST CAPITAL — FACULTY OF CS & IT`,
        `Course: ${lec.courseCode} — ${lec.courseTitle}`,
        `${lec.week} • ${lec.pages} slides • Updated ${lec.updatedAt}`,
        `Topic: ${lec.topic}`,
        ``,
        `Lecture Summary:`,
        lec.summary,
        ``,
        `Key Topics:`,
        ...lec.keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`),
      ].join('\n');

      triggerClientFileDownload(lec.fileName, fileContent);
      markDownloaded(lec.id);
    },
    [markDownloaded]
  );

  const handleDownloadSection = useCallback(
    (sec: CourseSectionMaterial) => {
      const fileContent = [
        `UNIVERSITY OF EAST CAPITAL — FACULTY OF CS & IT`,
        `Course: ${selectedCourse?.code ?? ''} — ${selectedCourse?.title ?? ''}`,
        `${sec.sectionLabel} • ${sec.schedule} • ${sec.room}`,
        `TA: ${sec.taName}`,
        `Topic: ${sec.title}`,
        ``,
        `Section Overview:`,
        sec.summary,
        ``,
        `Covered Points:`,
        ...sec.keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`),
      ].join('\n');

      triggerClientFileDownload(sec.fileName, fileContent);
      markDownloaded(sec.id);
    },
    [markDownloaded, selectedCourse?.code, selectedCourse?.title]
  );

  const handleDownloadQuiz = useCallback(
    (quiz: CourseQuizItem) => {
      const fileContent = [
        `UNIVERSITY OF EAST CAPITAL — FACULTY OF CS & IT`,
        `Course: ${selectedCourse?.code ?? ''} — ${selectedCourse?.title ?? ''}`,
        `Quiz: ${quiz.title}`,
        `Topics: ${quiz.topic}`,
        `Date: ${quiz.date} • Duration: ${quiz.duration}`,
        `Status: ${quiz.status}${
          quiz.score !== undefined ? ` • Score: ${quiz.score}/${quiz.maxScore}` : ''
        }`,
        ``,
        `Use this sheet to review quiz concepts and key problem patterns.`,
      ].join('\n');

      triggerClientFileDownload(quiz.fileName, fileContent);
      markDownloaded(quiz.id);
    },
    [markDownloaded, selectedCourse?.code, selectedCourse?.title]
  );

  const handleOpenCourse = useCallback(
    (code: string) => {
      setSelectedCourseCode(code);
      setActiveSection('lecture');
      const hasPending = assignments.some((a) => a.courseCode === code && a.status === 'Pending');
      setCourseAssignmentFilter(hasPending ? 'Pending' : 'Submitted');
    },
    [assignments]
  );

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div className={!selectedCourse ? 'uec-page-back' : 'hidden'}>
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
              Courses
            </h1>
          </div>
        </div>

        {/* Courses Grid/List */}
        <div className="px-5 pt-2 space-y-3.5">
          {COURSE_ATTENDANCE.map((course, idx) => {
            const banner = COURSE_CARD_BANNERS[course.code];
            if (banner) {
              const maskGradient = `linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,1) ${banner.maskFadeStart}, rgba(0,0,0,0.48) ${banner.maskFadeMid}, rgba(0,0,0,0) ${banner.maskFadeEnd})`;

              return (
                <button
                  key={course.code}
                  type="button"
                  onClick={() => handleOpenCourse(course.code)}
                  className="relative w-full h-[114px] text-left rounded-[20px] overflow-hidden flex items-center justify-between gap-2 pl-[42%] pr-3 py-2.5 active:scale-[0.99] transition-transform cursor-pointer shrink-0"
                  style={{
                    background:
                      'linear-gradient(90deg, #09163A 0%, #47216E 46%, #32226D 72%, #1E2465 100%)',
                    border: '1px solid rgba(130, 148, 228, 0.44)',
                    boxShadow: '0 8px 22px rgba(7, 10, 32, 0.42)',
                  }}
                >
                  {/* Left Feathered Course Illustration */}
                  {banner.mode === 'bg' ? (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundImage: `url('${banner.imageSrc}')`,
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '96% auto',
                        backgroundPosition: '2% 58%',
                        maskImage: maskGradient,
                        WebkitMaskImage: maskGradient,
                      }}
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                      style={{
                        maskImage: maskGradient,
                        WebkitMaskImage: maskGradient,
                      }}
                    >
                      <img
                        src={banner.imageSrc}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="absolute top-1/2 -translate-y-1/2 max-w-none object-cover object-left select-none"
                        style={{
                          left: banner.left,
                          width: banner.width,
                          height: banner.height,
                        }}
                        draggable={false}
                      />
                    </div>
                  )}

                  {/* Soft Purple-Indigo Blend Overlay over Seam */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(10, 20, 52, 0.02) 0%, rgba(71, 33, 110, 0.42) 38%, rgba(71, 33, 110, 0.94) 50%, rgba(50, 34, 109, 0.97) 74%, rgba(30, 36, 101, 0.99) 100%)',
                    }}
                  />

                  {/* Right Content Column */}
                  <div className="relative z-10 min-w-0 flex-1 space-y-1">
                    <div className="flex items-center">
                      <span
                        className="px-2.5 py-[2px] rounded-full text-[9.5px] font-sans font-extrabold tracking-[0.02em] shrink-0"
                        style={{
                          backgroundColor: '#FDE6A0',
                          color: '#1A1B38',
                        }}
                      >
                        {course.code}
                      </span>
                    </div>

                    <h2 className="text-[clamp(15.5px,4.1vw,18px)] font-sans font-extrabold text-white leading-[1.12] tracking-[-0.018em]">
                      {banner.titleLines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </h2>

                    <p className="text-[11px] font-sans font-medium text-[#C4CAE6] flex items-center gap-1 leading-tight">
                      <GraduationCap className="w-3.5 h-3.5 shrink-0 text-[#A8B0D6]" />
                      <span className="whitespace-normal">{course.instructor}</span>
                    </p>
                  </div>

                  {/* Right Circular Chevron */}
                  <div
                    className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'rgba(13, 16, 46, 0.38)',
                      color: '#FFFFFF',
                    }}
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                  </div>
                </button>
              );
            }

            const isAccent = idx % 2 === 1;
            const cardBorder = isAccent
              ? 'var(--border-accent-card)'
              : 'var(--border-color)';

            return (
              <button
                key={course.code}
                type="button"
                onClick={() => handleOpenCourse(course.code)}
                className="w-full text-left rounded-[20px] p-4 flex items-center justify-between gap-3 active:scale-[0.99] transition-transform cursor-pointer"
                style={{
                  backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                  border: `1px solid ${cardBorder}`,
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10.5px] font-sans font-bold tracking-wide"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      {course.code}
                    </span>
                    <span className="text-[11px] font-sans text-[var(--text-secondary)] flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                      <span>{course.instructor}</span>
                    </span>
                  </div>

                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                    {course.title}
                  </h2>
                </div>

                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: `1px solid ${cardBorder}`,
                    color: 'var(--text-accent)',
                  }}
                >
                  <ChevronRight className="w-5 h-5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedCourse && (
        <div className="uec-page-forward">
          {/* Consolidated Course Header */}
          <div className="px-5 pt-5 pb-3 flex items-start gap-2">
            <button
              type="button"
              onClick={() => setSelectedCourseCode(null)}
              aria-label="Back to Courses"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[11px] font-sans font-bold text-[var(--text-accent)] tracking-wide">
                {selectedCourse.code} • {selectedCourse.instructor}
              </p>
              <h1 className="mt-0.5 font-serif font-bold text-[18.5px] text-[var(--text-primary)] leading-snug">
                {selectedCourse.title}
              </h1>
            </div>
          </div>

          {/* 6-Section Course Navigation Grid */}
          <div className="px-5 pb-4">
            <div className="grid grid-cols-3 gap-2">
              {COURSE_SECTIONS_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSection(tab.id)}
                    className="min-h-[56px] px-2 py-2.5 rounded-[14px] flex flex-col items-center justify-center gap-1.5 text-center transition-all active:scale-[0.98] cursor-pointer"
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                            border: '1px solid transparent',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    <Icon
                      className="w-[18px] h-[18px] shrink-0"
                      style={{
                        color: isActive ? 'var(--pill-active-text)' : 'var(--text-accent)',
                      }}
                    />
                    <span className="text-[11.5px] font-sans font-bold leading-tight truncate w-full">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-5">
            {/* 1. LECTURE SECTION */}
            {activeSection === 'lecture' && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--text-accent)]" />
                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                    Lectures
                  </h2>
                </div>

                {courseLectures.length === 0 ? (
                  <div
                    className="rounded-[18px] p-4 text-[12px] text-[var(--text-secondary)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    No lectures uploaded for this course yet.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {courseLectures.map((lec, idx) => {
                      const isDownloaded = downloadedId === lec.id;
                      const isAccent = idx % 2 === 1;
                      const cardBorder = isAccent
                        ? 'var(--border-accent-card)'
                        : 'var(--border-color)';

                      return (
                        <div
                          key={lec.id}
                          className="rounded-[18px] p-4 space-y-3"
                          style={{
                            backgroundColor: isAccent
                              ? 'var(--bg-card-accent)'
                              : 'var(--bg-card)',
                            border: `1px solid ${cardBorder}`,
                            boxShadow: 'var(--shadow-card)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                                {lec.week} • {lec.pages} slides
                              </p>
                              <h3 className="mt-0.5 text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                                {lec.topic}
                              </h3>
                              <p className="mt-1 text-[11px] font-sans text-[var(--text-secondary)] truncate">
                                Updated {lec.updatedAt}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  id: lec.id,
                                  meta: `${lec.courseCode} • ${lec.week} (${lec.pages} pages)`,
                                  title: lec.topic,
                                  heading: 'Lecture Summary',
                                  summary: lec.summary,
                                  keyPoints: lec.keyPoints,
                                  fileName: lec.fileName,
                                  fileSub: `${lec.fileSize} • ${lec.pages} slides`,
                                  onDownload: () => handleDownloadLecture(lec),
                                })
                              }
                              aria-label={`Preview ${lec.topic}`}
                              className="min-w-[54px] h-[50px] px-2.5 rounded-[12px] flex flex-col items-center justify-center gap-0.5 font-sans font-bold text-[10.5px] hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0"
                              style={{
                                backgroundColor: 'var(--btn-primary-bg)',
                                color: 'var(--btn-primary-text)',
                              }}
                            >
                              <BookOpen className="w-3.5 h-3.5" strokeWidth={2} />
                              <span>Preview</span>
                            </button>
                          </div>

                          {/* Explanation PDF Download Bar */}
                          <button
                            type="button"
                            onClick={() => handleDownloadLecture(lec)}
                            className="w-full min-h-[46px] rounded-[12px] px-3.5 py-2 flex items-center justify-between gap-3 transition-opacity hover:opacity-90 cursor-pointer text-left"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: `1px solid ${cardBorder}`,
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: isDark
                                    ? 'rgba(243, 227, 178, 0.14)'
                                    : 'var(--bg-card)',
                                  border: `1px solid ${cardBorder}`,
                                  color: 'var(--text-accent)',
                                }}
                              >
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
                                  {lec.fileName}
                                </p>
                                <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                                  {lec.fileSize}
                                </p>
                              </div>
                            </div>
                            <span
                              className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold"
                              style={{
                                color: isDownloaded
                                  ? 'var(--status-text)'
                                  : 'var(--text-accent)',
                              }}
                            >
                              {isDownloaded ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span>Downloaded</span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-4 h-4" />
                                  <span>Download</span>
                                </>
                              )}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 2. SECTION (LABS & TUTORIALS) */}
            {activeSection === 'section' && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[var(--text-accent)]" />
                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                    Sections
                  </h2>
                </div>

                {courseSections.length === 0 ? (
                  <div
                    className="rounded-[18px] p-4 text-[12px] text-[var(--text-secondary)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    No section materials posted for this course yet.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {courseSections.map((sec, idx) => {
                      const isDownloaded = downloadedId === sec.id;
                      const isAccent = idx % 2 === 1;
                      const cardBorder = isAccent
                        ? 'var(--border-accent-card)'
                        : 'var(--border-color)';

                      return (
                        <div
                          key={sec.id}
                          className="rounded-[18px] p-4 space-y-3"
                          style={{
                            backgroundColor: isAccent
                              ? 'var(--bg-card-accent)'
                              : 'var(--bg-card)',
                            border: `1px solid ${cardBorder}`,
                            boxShadow: 'var(--shadow-card)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                                {sec.sectionLabel}
                              </p>
                              <h3 className="mt-0.5 text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                                {sec.title}
                              </h3>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  id: sec.id,
                                  meta: `${selectedCourse.code} • ${sec.sectionLabel}`,
                                  title: sec.title,
                                  heading: 'Section Overview',
                                  summary: sec.summary,
                                  keyPoints: sec.keyPoints,
                                  fileName: sec.fileName,
                                  fileSub: `${sec.fileSize} • ${sec.room}`,
                                  onDownload: () => handleDownloadSection(sec),
                                })
                              }
                              aria-label={`Preview ${sec.title}`}
                              className="min-w-[54px] h-[50px] px-2.5 rounded-[12px] flex flex-col items-center justify-center gap-0.5 font-sans font-bold text-[10.5px] hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0"
                              style={{
                                backgroundColor: 'var(--btn-primary-bg)',
                                color: 'var(--btn-primary-text)',
                              }}
                            >
                              <Layers className="w-3.5 h-3.5" strokeWidth={2} />
                              <span>Preview</span>
                            </button>
                          </div>

                          {/* TA, Schedule & Room Metadata */}
                          <div
                            className="rounded-[12px] px-3 py-2.5 space-y-1.5 text-[11.5px] font-sans text-[var(--text-secondary)]"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: `1px solid ${cardBorder}`,
                            }}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <GraduationCap className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                              <span className="truncate text-[var(--text-primary)] font-medium">
                                {sec.taName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="flex items-center gap-1.5 tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                                <span>{sec.schedule}</span>
                              </span>
                              <span className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                                <span>{sec.room}</span>
                              </span>
                            </div>
                          </div>

                          {/* Section Sheet PDF Download Bar */}
                          <button
                            type="button"
                            onClick={() => handleDownloadSection(sec)}
                            className="w-full min-h-[46px] rounded-[12px] px-3.5 py-2 flex items-center justify-between gap-3 transition-opacity hover:opacity-90 cursor-pointer text-left"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: `1px solid ${cardBorder}`,
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: isDark
                                    ? 'rgba(243, 227, 178, 0.14)'
                                    : 'var(--bg-card)',
                                  border: `1px solid ${cardBorder}`,
                                  color: 'var(--text-accent)',
                                }}
                              >
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
                                  {sec.fileName}
                                </p>
                                <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                                  {sec.fileSize}
                                </p>
                              </div>
                            </div>
                            <span
                              className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold"
                              style={{
                                color: isDownloaded
                                  ? 'var(--status-text)'
                                  : 'var(--text-accent)',
                              }}
                            >
                              {isDownloaded ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span>Downloaded</span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-4 h-4" />
                                  <span>Download</span>
                                </>
                              )}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 3. ASSIGNMENT SECTION */}
            {activeSection === 'assignment' && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-[var(--text-accent)]" />
                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                    Assignments
                  </h2>
                </div>

                {/* Two Options Only: Pending & Submitted */}
                <div className="grid grid-cols-2 gap-2">
                  {(['Pending', 'Submitted'] as const).map((tab) => {
                    const isActive = courseAssignmentFilter === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setCourseAssignmentFilter(tab)}
                        className="min-h-[36px] px-3 py-1.5 rounded-full text-[12px] font-sans font-semibold transition-all cursor-pointer"
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--pill-active-bg)',
                                color: 'var(--pill-active-text)',
                                boxShadow: 'var(--shadow-card)',
                              }
                            : {
                                backgroundColor: 'var(--pill-inactive-bg)',
                                border: '1px solid var(--pill-inactive-border)',
                                color: 'var(--pill-inactive-text)',
                              }
                        }
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>

                {filteredCourseAssignments.length === 0 ? (
                  <div
                    className="rounded-[18px] p-4 text-[13px] text-[var(--text-secondary)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {courseAssignmentFilter === 'Pending'
                      ? 'No pending assignments for this course.'
                      : 'No submitted assignments for this course yet.'}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredCourseAssignments.map((item, idx) => (
                      <AssignmentCard
                        key={item.id}
                        item={item}
                        cardVariant={idx % 2 === 1 ? 'accent' : 'default'}
                        isDownloaded={downloadedId === item.id}
                        onDownloadBrief={handleDownloadAssignmentBrief}
                        pickedFile={selectedFiles[item.id]}
                        uploadError={uploadErrors[item.id]}
                        isEditingSubmitted={editingSubmittedId === item.id}
                        onStartEditSubmitted={setEditingSubmittedId}
                        onCancelEditSubmitted={handleCancelEditSubmitted}
                        onFilePick={handleFilePick}
                        onRemoveSelectedFile={handleRemoveSelectedFile}
                        onSubmit={handleSubmit}
                        inputIdPrefix={`course-${selectedCourse.code}`}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 4. QUIZZES SECTION */}
            {activeSection === 'quizzes' && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[var(--text-accent)]" />
                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                    Quizzes
                  </h2>
                </div>

                {courseQuizzes.length === 0 ? (
                  <div
                    className="rounded-[18px] p-4 text-[12px] text-[var(--text-secondary)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    No quizzes scheduled for this course yet.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {courseQuizzes.map((quiz, idx) => {
                      const isDownloaded = downloadedId === quiz.id;
                      const isCompleted = quiz.status === 'Completed';
                      const isAccent = idx % 2 === 1;
                      const cardBorder = isAccent
                        ? 'var(--border-accent-card)'
                        : 'var(--border-color)';

                      return (
                        <div
                          key={quiz.id}
                          className="rounded-[18px] p-4 space-y-3"
                          style={{
                            backgroundColor: isAccent
                              ? 'var(--bg-card-accent)'
                              : 'var(--bg-card)',
                            border: `1px solid ${cardBorder}`,
                            boxShadow: 'var(--shadow-card)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
                                {selectedCourse.code}
                              </p>
                              <h3 className="mt-0.5 text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                                {quiz.title}
                              </h3>
                            </div>

                            <span
                              className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold shrink-0 flex items-center gap-1 tabular-nums"
                              style={
                                isCompleted
                                  ? {
                                      backgroundColor: 'var(--status-bg)',
                                      border: '1px solid var(--status-border)',
                                      color: 'var(--status-text)',
                                    }
                                  : {
                                      backgroundColor: 'var(--status-pending-bg)',
                                      color: 'var(--status-pending-text)',
                                    }
                              }
                            >
                              {isCompleted ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              <span>
                                {isCompleted && quiz.score !== undefined
                                  ? `Score · ${quiz.score}/${quiz.maxScore}`
                                  : 'Upcoming'}
                              </span>
                            </span>
                          </div>

                          {/* Date & Duration Bar */}
                          <div
                            className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2 text-[11.5px] font-sans tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: `1px solid ${cardBorder}`,
                            }}
                          >
                            <span className="flex items-center gap-1.5 text-[var(--text-primary)] font-medium">
                              <CalendarClock className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                              <span>{quiz.date}</span>
                            </span>
                            <span className="flex items-center gap-1 text-[var(--text-secondary)] font-semibold shrink-0">
                              <Clock className="w-3.5 h-3.5 text-[var(--text-accent)]" />
                              <span>{quiz.duration}</span>
                            </span>
                          </div>

                          {/* Quiz Study / Answers PDF Download */}
                          <button
                            type="button"
                            onClick={() => handleDownloadQuiz(quiz)}
                            className="w-full min-h-[46px] rounded-[12px] px-3.5 py-2 flex items-center justify-between gap-3 transition-opacity hover:opacity-90 cursor-pointer text-left"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: `1px solid ${cardBorder}`,
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: isDark
                                    ? 'rgba(243, 227, 178, 0.14)'
                                    : 'var(--bg-card)',
                                  border: `1px solid ${cardBorder}`,
                                  color: 'var(--text-accent)',
                                }}
                              >
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
                                  {quiz.fileName}
                                </p>
                              </div>
                            </div>
                            <span
                              className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold"
                              style={{
                                color: isDownloaded
                                  ? 'var(--status-text)'
                                  : 'var(--text-accent)',
                              }}
                            >
                              {isDownloaded ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span>Downloaded</span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-4 h-4" />
                                  <span>Download</span>
                                </>
                              )}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 5. GRADE SECTION */}
            {activeSection === 'grade' && (
              <section className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[var(--text-accent)]" />
                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                    Grades
                  </h2>
                </div>

                {!courseGrade ? (
                  <div
                    className="rounded-[18px] p-4 text-[12px] text-[var(--text-secondary)]"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    Grade record is not available yet for this course.
                  </div>
                ) : (
                  <>
                    {/* Overall Grade Summary Card */}
                    <div
                      className="rounded-[20px] p-4 space-y-3"
                      style={{
                        backgroundColor: 'var(--bg-card-accent)',
                        border: '1px solid var(--border-accent-card)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] uppercase tracking-wider">
                            Total Course Score
                          </p>
                          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                            <span className="text-[28px] font-sans font-extrabold text-[var(--text-primary)] leading-none">
                              {courseGradeTotal}
                            </span>
                            <span className="text-[13px] font-sans font-semibold text-[var(--text-secondary)]">
                              / 100
                            </span>
                          </div>
                        </div>

                        <div
                          className="min-w-[58px] h-[54px] px-3 rounded-[16px] flex flex-col items-center justify-center shrink-0"
                          style={{
                            backgroundColor: 'var(--btn-primary-bg)',
                            color: 'var(--btn-primary-text)',
                          }}
                        >
                          <span className="text-[9.5px] font-sans font-bold uppercase tracking-wider opacity-80">
                            Grade
                          </span>
                          <span className="text-[19px] font-sans font-extrabold leading-none">
                            {courseGrade.letter}
                          </span>
                        </div>
                      </div>

                      <div
                        className="h-2.5 w-full rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-subcard)' }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, courseGradeTotal)}%`,
                            backgroundColor: 'var(--text-accent)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Component Breakdown List */}
                    <div
                      className="rounded-[20px] p-4 space-y-3.5"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      {(
                        [
                          { label: 'Quizzes', value: courseGrade.quiz, max: 10 },
                          { label: 'Attendance', value: courseGrade.attendance, max: 10 },
                          { label: 'Midterm Exam', value: courseGrade.midterm, max: 20 },
                          { label: 'Classwork (CW)', value: courseGrade.cw, max: 10 },
                          { label: 'Homework (HW)', value: courseGrade.hw, max: 10 },
                          { label: 'Final Exam', value: courseGrade.finalExam, max: 40 },
                        ] as const
                      ).map((row) => {
                        const pct = Math.round((row.value / row.max) * 100);
                        return (
                          <div key={row.label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[12.5px] font-sans">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {row.label}
                              </span>
                              <span className="font-bold text-[var(--text-accent)] tabular-nums">
                                {row.value}{' '}
                                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                                  / {row.max}
                                </span>
                              </span>
                            </div>
                            <div
                              className="h-2 w-full rounded-full overflow-hidden"
                              style={{ backgroundColor: 'var(--bg-subcard)' }}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, pct)}%`,
                                  backgroundColor: 'var(--btn-primary-bg)',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* 6. ATTENDANCE SECTION */}
            {activeSection === 'attendance' && (
              <section className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[var(--text-accent)]" />
                  <h2 className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                    Attendance
                  </h2>
                </div>

                {/* Summary Card */}
                <div
                  className="rounded-[20px] p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-card-accent)',
                    border: '1px solid var(--border-accent-card)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] uppercase tracking-wider">
                        Attendance Rate
                      </p>
                      <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                        <span className="text-[28px] font-sans font-extrabold text-[var(--text-primary)] leading-none">
                          {attendancePct}%
                        </span>
                        <span className="text-[12px] font-sans font-semibold text-[var(--text-secondary)]">
                          ({selectedCourse.attendedCount} / {selectedCourse.totalCount} Sessions)
                        </span>
                      </div>
                    </div>

                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-sans font-semibold shrink-0"
                      style={
                        attendancePct >= 75
                          ? {
                              backgroundColor: 'var(--status-bg)',
                              border: '1px solid var(--status-border)',
                              color: 'var(--status-text)',
                            }
                          : {
                              backgroundColor: 'var(--status-danger-bg)',
                              border: '1px solid var(--status-danger-border)',
                              color: 'var(--status-danger-text)',
                            }
                      }
                    >
                      {attendancePct >= 75 ? 'Good Standing' : 'Warning'}
                    </span>
                  </div>

                  <div
                    className="h-2.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-subcard)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, attendancePct)}%`,
                        backgroundColor:
                          attendancePct >= 75
                            ? 'var(--status-text)'
                            : 'var(--status-danger-text)',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                    <span>Present: {selectedCourse.attendedCount} sessions</span>
                    <span>
                      Absent:{' '}
                      {Math.max(0, selectedCourse.totalCount - selectedCourse.attendedCount)}{' '}
                      {selectedCourse.totalCount - selectedCourse.attendedCount === 1
                        ? 'session'
                        : 'sessions'}
                    </span>
                  </div>
                </div>

                {/* Session-by-Session Log */}
                <div className="space-y-2.5">
                  <p className="text-[12px] font-sans font-bold text-[var(--text-primary)]">
                    Recent Sessions Log
                  </p>
                  {courseAttendanceLog.length === 0 ? (
                    <div
                      className="rounded-[18px] p-4 text-[12px] text-[var(--text-secondary)]"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      No session attendance entries recorded yet.
                    </div>
                  ) : (
                    courseAttendanceLog.map((entry) => {
                      const isPresent = entry.status === 'Present';
                      return (
                        <div
                          key={entry.id}
                          className="rounded-[16px] px-3.5 py-3 flex items-center justify-between gap-3"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            boxShadow: 'var(--shadow-card)',
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)] truncate">
                              {entry.sessionTitle}
                            </p>
                            <p className="mt-0.5 text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                              {entry.type} • {entry.date}
                            </p>
                          </div>

                          <span
                            className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold shrink-0 inline-flex items-center gap-1"
                            style={
                              isPresent
                                ? {
                                    backgroundColor: 'var(--status-bg)',
                                    border: '1px solid var(--status-border)',
                                    color: 'var(--status-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--status-danger-bg)',
                                    border: '1px solid var(--status-danger-border)',
                                    color: 'var(--status-danger-text)',
                                  }
                            }
                          >
                            {isPresent ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            <span>{entry.status}</span>
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      {/* Slide Deck / Section Sheet Reader Modal */}
      <AnimatePresence>
        {previewDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center"
            onClick={() => setPreviewDoc(null)}
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-[26px] p-5 pb-8 space-y-4"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderTop: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                    {previewDoc.meta}
                  </p>
                  <h3 className="mt-0.5 text-[16px] font-sans font-bold text-[var(--text-primary)]">
                    {previewDoc.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="Close material preview"
                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="rounded-[16px] p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2 text-[var(--text-accent)] text-[12px] font-semibold">
                  <BookOpen className="w-4 h-4" />
                  <span>{previewDoc.heading}</span>
                </div>
                <div
                  className="pt-2 space-y-1.5"
                  style={{ borderTop: '1px solid var(--border-color)' }}
                >
                  <p className="text-[11px] font-semibold text-[var(--text-accent)]">
                    Key Topics
                  </p>
                  <ul className="space-y-1 text-[12px] text-[var(--text-secondary)] list-disc pl-4">
                    {previewDoc.keyPoints.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div
                className="rounded-[12px] px-3.5 py-2.5 flex items-center gap-2.5"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <FileText className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-sans font-semibold text-[var(--text-primary)] truncate">
                    {previewDoc.fileName}
                  </p>
                  <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                    {previewDoc.fileSub}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={previewDoc.onDownload}
                  className="flex-1 h-[44px] rounded-[12px] font-sans font-semibold text-[13px] flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  {downloadedId === previewDoc.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Download PDF</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="h-[44px] px-5 rounded-[12px] font-sans font-semibold text-[13px] transition-opacity hover:opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
