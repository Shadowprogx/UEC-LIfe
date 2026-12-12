import type { DayName, ScheduleSession, SessionAttendanceStatus } from './campusData';
import { REAL_PARTICIPANTS } from './realStudentsData';

export type FacultyGroupCode =
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'B1'
  | 'B2'
  | 'B3'
  | 'C1'
  | 'C2'
  | 'C3';

export const FACULTY_GROUPS: FacultyGroupCode[] = [
  'A1',
  'A2',
  'A3',
  'A4',
  'B1',
  'B2',
  'B3',
  'C1',
  'C2',
  'C3',
];

export const PRIMARY_STUDENT_ID = '26100477';

export function isPrimaryStudentId(univId: string): boolean {
  const cleaned = univId.trim();
  return cleaned === PRIMARY_STUDENT_ID || cleaned === '477';
}

export interface FacultyStudent {
  id: string;
  universityId: string;
  name: string;
  group: FacultyGroupCode;
  email: string;
}

export function isFacultyGroupCode(value: string): value is FacultyGroupCode {
  return (FACULTY_GROUPS as string[]).includes(value);
}

// All 155 real UEC participants from official course roster (putting Shady Walid Taha Ahmed first in C2)
export const FACULTY_STUDENTS: FacultyStudent[] = [...REAL_PARTICIPANTS].sort((a, b) => {
  if (a.universityId === PRIMARY_STUDENT_ID) return -1;
  if (b.universityId === PRIMARY_STUDENT_ID) return 1;
  return a.name.localeCompare(b.name);
});

export const TOTAL_FACULTY_STUDENTS = FACULTY_STUDENTS.length;

export const FACULTY_STUDENTS_BY_GROUP: Record<FacultyGroupCode, FacultyStudent[]> =
  FACULTY_GROUPS.reduce(
    (acc, group) => {
      acc[group] = FACULTY_STUDENTS.filter((st) => st.group === group);
      return acc;
    },
    {} as Record<FacultyGroupCode, FacultyStudent[]>
  );

export function findFacultyStudentByUniversityId(univId: string): FacultyStudent | undefined {
  const cleaned = univId.trim();
  if (cleaned === '477') {
    return FACULTY_STUDENTS.find((s) => s.universityId === PRIMARY_STUDENT_ID);
  }
  return FACULTY_STUDENTS.find((s) => s.universityId === cleaned || s.id === cleaned);
}

type SlotKey = '09-11' | '11-01' | '01-02' | '02-04';

const SLOT_TIMES: Record<SlotKey, { startTime: string; endTime: string }> = {
  '09-11': { startTime: '09:00 AM', endTime: '11:00 AM' },
  '11-01': { startTime: '11:00 AM', endTime: '01:00 PM' },
  '01-02': { startTime: '01:00 PM', endTime: '02:00 PM' },
  '02-04': { startTime: '02:00 PM', endTime: '04:00 PM' },
};

interface SessionSeed {
  day: DayName;
  slot: SlotKey;
  type: ScheduleSession['type'];
  code: string;
  title: string;
  instructor: string;
  location: string;
  status: SessionAttendanceStatus;
}

function materializeSchedule(group: FacultyGroupCode, seeds: SessionSeed[]): ScheduleSession[] {
  return seeds.map((seed, idx) => {
    const times = SLOT_TIMES[seed.slot];
    return {
      id: `${group.toLowerCase()}-${seed.day.slice(0, 3).toLowerCase()}-${idx + 1}`,
      day: seed.day,
      startTime: times.startTime,
      endTime: times.endTime,
      type: seed.type,
      code: seed.code,
      title: seed.title,
      instructor: seed.instructor,
      location: seed.location,
      attended: seed.status === 'attended',
      attendanceStatus: seed.status,
    };
  });
}

// Track-based distinct weekly schedules:
// Every one of the 10 groups (A1, A2, A3, A4, B1, B2, B3, C1, C2, C3)
// has a completely distinct combination of days, times, labs, and tutorial rooms.
const RAW_GROUP_SCHEDULES: Record<FacultyGroupCode, SessionSeed[]> = {
  A1: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Sunday', slot: '02-04', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building A – Room (A104)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-221)', status: 'attended' },
    { day: 'Tuesday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Tuesday', slot: '02-04', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building A – Lab (A-225)', status: 'absent' },
    { day: 'Wednesday', slot: '09-11', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Wednesday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (3)', status: 'upcoming' },
    { day: 'Thursday', slot: '09-11', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Thursday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
  ],
  A2: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Sunday', slot: '11-01', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-222)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Monday', slot: '02-04', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building C – Lab (C-108)', status: 'attended' },
    { day: 'Tuesday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Tuesday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Wednesday', slot: '09-11', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Wednesday', slot: '11-01', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building A – Room (A106)', status: 'upcoming' },
    { day: 'Thursday', slot: '09-11', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Thursday', slot: '11-01', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (2)', status: 'upcoming' },
  ],
  A3: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Sunday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (4)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Tuesday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Tuesday', slot: '11-01', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building C – Room (004)', status: 'absent' },
    { day: 'Wednesday', slot: '09-11', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Wednesday', slot: '02-04', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building A – Lab (A-225)', status: 'upcoming' },
    { day: 'Thursday', slot: '09-11', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Thursday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Thursday', slot: '02-04', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-223)', status: 'upcoming' },
  ],
  A4: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building C – Lab (C-109)', status: 'attended' },
    { day: 'Tuesday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (002)', status: 'attended' },
    { day: 'Tuesday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (5)', status: 'attended' },
    { day: 'Wednesday', slot: '09-11', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Wednesday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Wednesday', slot: '02-04', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-221)', status: 'upcoming' },
    { day: 'Thursday', slot: '09-11', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (2)', status: 'upcoming' },
    { day: 'Thursday', slot: '11-01', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building A – Room (A108)', status: 'upcoming' },
  ],
  B1: [
    { day: 'Sunday', slot: '11-01', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Sunday', slot: '02-04', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building A – Lab (A-224)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Monday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (1)', status: 'attended' },
    { day: 'Tuesday', slot: '11-01', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Tuesday', slot: '02-04', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building A – Room (A104)', status: 'absent' },
    { day: 'Wednesday', slot: '09-11', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-222)', status: 'upcoming' },
    { day: 'Wednesday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Wednesday', slot: '02-04', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (3)', status: 'upcoming' },
    { day: 'Thursday', slot: '11-01', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (3)', status: 'upcoming' },
  ],
  B2: [
    { day: 'Sunday', slot: '09-11', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building A – Room (A106)', status: 'attended' },
    { day: 'Sunday', slot: '11-01', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Monday', slot: '02-04', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-221)', status: 'attended' },
    { day: 'Tuesday', slot: '09-11', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building C – Lab (C-108)', status: 'attended' },
    { day: 'Tuesday', slot: '11-01', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Tuesday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Wednesday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (2)', status: 'upcoming' },
    { day: 'Wednesday', slot: '02-04', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (3)', status: 'upcoming' },
    { day: 'Thursday', slot: '11-01', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (3)', status: 'upcoming' },
  ],
  B3: [
    { day: 'Sunday', slot: '11-01', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Sunday', slot: '02-04', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-223)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building C – Room (004)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Tuesday', slot: '11-01', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Hall (003)', status: 'attended' },
    { day: 'Tuesday', slot: '02-04', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (4)', status: 'absent' },
    { day: 'Wednesday', slot: '11-01', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building A – Lab (A-225)', status: 'upcoming' },
    { day: 'Wednesday', slot: '02-04', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (3)', status: 'upcoming' },
    { day: 'Thursday', slot: '11-01', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building E – Room (3)', status: 'upcoming' },
    { day: 'Thursday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
  ],
  C1: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Sunday', slot: '11-01', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building A – Room (A104)', status: 'attended' },
    { day: 'Sunday', slot: '02-04', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (1)', status: 'attended' },
    { day: 'Monday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Tuesday', slot: '09-11', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-221)', status: 'attended' },
    { day: 'Tuesday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (1)', status: 'absent' },
    { day: 'Wednesday', slot: '11-01', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building C – Room (001)', status: 'upcoming' },
    { day: 'Thursday', slot: '11-01', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building A – Lab (A-225)', status: 'upcoming' },
  ],
  C2: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Sunday', slot: '02-04', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy + Support (Menna Matter & Mohamed Bahgat)', location: 'Building E – Room (1)', status: 'attended' },
    { day: 'Monday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Monday', slot: '02-04', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Mahmoud Khaled & Eng. Eman Ashraf', location: 'Building A – Room (A-223)', status: 'absent' },
    { day: 'Tuesday', slot: '11-01', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Ehab Ashraf & Eng. Radwa Taher', location: 'Building A – Room (A-225)', status: 'attended' },
    { day: 'Tuesday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (2)', status: 'absent' },
    { day: 'Wednesday', slot: '11-01', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building C – Room (001)', status: 'upcoming' },
    { day: 'Wednesday', slot: '02-04', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed & Eng. Eman Safwat', location: 'Building A – Room (A106)', status: 'upcoming' },
  ],
  C3: [
    { day: 'Sunday', slot: '09-11', type: 'Lecture', code: 'CIT014', title: 'Structure Programming', instructor: 'Dr. Ashraf Deraz', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Sunday', slot: '02-04', type: 'Lecture', code: 'MAT111', title: 'Mathematics I', instructor: 'Dr. Hany Nasry', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Monday', slot: '09-11', type: 'Lecture', code: 'PHY211', title: 'Physics II', instructor: 'Dr. Osama Mohamed', location: 'Building C – Room (001)', status: 'attended' },
    { day: 'Monday', slot: '11-01', type: 'Lecture', code: 'UC2', title: 'Climate Change', instructor: 'Dr. Nehal Fawzy', location: 'Building E – Room (1)', status: 'attended' },
    { day: 'Monday', slot: '01-02', type: 'Activity', code: 'CAMPUS', title: 'CAMPUS Life & Student Activities', instructor: 'Student Activities', location: 'University Campus', status: 'upcoming' },
    { day: 'Tuesday', slot: '09-11', type: 'Tutorial', code: 'MAT111', title: 'Mathematics I', instructor: 'Eng. Youssef El-Sayed', location: 'Building C – Room (004)', status: 'attended' },
    { day: 'Wednesday', slot: '11-01', type: 'Lecture', code: 'UC1', title: 'Critical Thinking', instructor: 'Dr. Marwa Mostafa', location: 'Building C – Room (001)', status: 'upcoming' },
    { day: 'Wednesday', slot: '01-02', type: 'Practical', code: 'CIT014', title: 'Project (Structural Programming)', instructor: 'Dr. Khaled', location: 'C2 – Room (3)', status: 'upcoming' },
    { day: 'Thursday', slot: '09-11', type: 'Lab', code: 'PHY211', title: 'Physics II', instructor: 'Eng. Salma Abdelrahman', location: 'Building A – Lab (A-222)', status: 'upcoming' },
    { day: 'Thursday', slot: '02-04', type: 'Lab', code: 'CIT014', title: 'Structured Programming', instructor: 'Eng. Karim Mansour', location: 'Building C – Lab (C-108)', status: 'upcoming' },
  ],
};

export const GROUP_SCHEDULES: Record<FacultyGroupCode, ScheduleSession[]> = FACULTY_GROUPS.reduce(
  (acc, group) => {
    acc[group] = materializeSchedule(group, RAW_GROUP_SCHEDULES[group]);
    return acc;
  },
  {} as Record<FacultyGroupCode, ScheduleSession[]>
);

export function getGroupSchedule(group: string): ScheduleSession[] {
  if (isFacultyGroupCode(group)) {
    return GROUP_SCHEDULES[group];
  }
  return GROUP_SCHEDULES.C2;
}
