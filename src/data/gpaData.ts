export type LetterGrade =
  | 'A+'
  | 'A'
  | 'A-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'C+'
  | 'C'
  | 'C-'
  | 'D+'
  | 'D'
  | 'F';

export interface CourseScoreBreakdown {
  quiz: number;       // /10
  attendance: number; // /10
  midterm: number;    // /20
  cw: number;         // /10
  hw: number;         // /10 (Assignments & Submissions)
  finalExam: number;  // /40
  bonus?: number;     // Extra bonus marks (0..5)
}

export interface GpaCourseRow {
  id: string;
  code: string;
  title: string;
  doctorName: string;
  taName?: string;
  grade: LetterGrade;
  scores: CourseScoreBreakdown;
  feedback?: string;
}

export const GRADE_POINTS: Record<LetterGrade, number> = {
  'A+': 4.0,
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  'D+': 1.3,
  D: 1.0,
  F: 0.0,
};

export function computeTotalScore(scores: CourseScoreBreakdown): number {
  const raw =
    scores.quiz +
    scores.attendance +
    scores.midterm +
    scores.cw +
    scores.hw +
    scores.finalExam +
    (scores.bonus ?? 0);
  return Math.min(100, Math.round(raw * 10) / 10);
}

export function scoreToLetterGrade(total: number): LetterGrade {
  if (total >= 93) return 'A+';
  if (total >= 89) return 'A';
  if (total >= 84) return 'A-';
  if (total >= 80) return 'B+';
  if (total >= 76) return 'B';
  if (total >= 72) return 'B-';
  if (total >= 68) return 'C+';
  if (total >= 64) return 'C';
  if (total >= 60) return 'C-';
  if (total >= 55) return 'D+';
  if (total >= 50) return 'D';
  return 'F';
}

export const INITIAL_GPA_COURSES: GpaCourseRow[] = [
  {
    id: 'gpa-1',
    code: 'CIT014',
    title: 'Structure Programming',
    doctorName: 'Dr. Ashraf Deraz',
    taName: 'Eng. Ehab Ashraf',
    grade: 'A',
    scores: { quiz: 9, attendance: 10, midterm: 18, cw: 9, hw: 9, finalExam: 36 },
    feedback: 'Excellent problem-solving accuracy and clean C implementations.',
  },
  {
    id: 'gpa-2',
    code: 'MAT111',
    title: 'Mathematics I',
    doctorName: 'Dr. Hany Nasry',
    taName: 'Eng. Menna Matter',
    grade: 'A-',
    scores: { quiz: 8, attendance: 10, midterm: 17, cw: 9, hw: 9, finalExam: 34 },
    feedback: 'Strong analytical steps on derivatives and optimization sheets.',
  },
  {
    id: 'gpa-3',
    code: 'PHY211',
    title: 'Physics II',
    doctorName: 'Dr. Osama Mohamed',
    taName: 'Eng. Mahmoud Khaled',
    grade: 'B+',
    scores: { quiz: 8, attendance: 9, midterm: 16, cw: 8, hw: 8, finalExam: 33 },
    feedback: 'Consistent lab measurements and clear RC circuit reports.',
  },
  {
    id: 'gpa-5',
    code: 'UC1',
    title: 'Critical Thinking',
    doctorName: 'Dr. Marwa Mostafa',
    grade: 'A-',
    scores: { quiz: 9, attendance: 9, midterm: 17, cw: 8, hw: 9, finalExam: 34 },
    feedback: 'Well-structured arguments and insightful seminar participation.',
  },
  {
    id: 'gpa-6',
    code: 'UC2',
    title: 'Climate Change',
    doctorName: 'Dr. Nehal Fawzy',
    taName: 'Eng. Menna Matter',
    grade: 'B+',
    scores: { quiz: 8, attendance: 9, midterm: 15, cw: 8, hw: 8, finalExam: 33 },
    feedback: 'Solid campus sustainability analysis and timely submissions.',
  },
];

export function computeSemesterStats(courses: GpaCourseRow[]) {
  const totalPoints = courses.reduce((sum, c) => sum + GRADE_POINTS[c.grade], 0);
  const gpa = courses.length > 0 ? totalPoints / courses.length : 0;
  const avgScore =
    courses.length > 0
      ? courses.reduce((sum, c) => sum + computeTotalScore(c.scores), 0) / courses.length
      : 0;
  return { totalPoints, gpa, avgScore };
}
