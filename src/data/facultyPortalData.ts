import type { FacultyGroupCode } from './facultyGroupsData';

export type UserRole = 'Student' | 'Doctor' | 'Teaching Assistant';

export const COURSE_IMAGE_BY_CODE: Record<string, string> = {
  CIT014: '/assets/aistudio/1796052416120_f832bb34.jpg',
  MAT111: '/assets/aistudio/1796060283708_c8c55c50.jpg',
  PHY211: '/assets/aistudio/1796060336715_3c5fb35b.jpg',
  UC1: '/assets/aistudio/1796060547340_0e557417.jpg',
  UC2: '/assets/aistudio/1796060597527_b61410fe.jpg',
};

export interface FacultyMemberProfile {
  id: string;
  name: string;
  role: 'Doctor' | 'Teaching Assistant';
  department: string;
  courseCode: string;
  courseTitle: string;
  courseImage: string;
  email: string;
  office: string;
  officeHours: string;
  assignedGroups?: FacultyGroupCode[];
}

export const FACULTY_DOCTORS: FacultyMemberProfile[] = [
  {
    id: 'DR-101',
    name: 'Dr. Ashraf Deraz',
    role: 'Doctor',
    department: 'Computer Science & IT',
    courseCode: 'CIT014',
    courseTitle: 'Structure Programming',
    courseImage: COURSE_IMAGE_BY_CODE.CIT014,
    email: 'dr.ashraf.deraz@gmail.com',
    office: 'Building C – Office 204',
    officeHours: 'Sun & Tue • 11:00 AM – 01:00 PM',
  },
  {
    id: 'DR-102',
    name: 'Dr. Hany Nasry',
    role: 'Doctor',
    department: 'Basic Sciences & Mathematics',
    courseCode: 'MAT111',
    courseTitle: 'Mathematics I',
    courseImage: COURSE_IMAGE_BY_CODE.MAT111,
    email: 'dr.hany.nasry@gmail.com',
    office: 'Building C – Office 112',
    officeHours: 'Sun & Mon • 12:00 PM – 02:00 PM',
  },
  {
    id: 'DR-103',
    name: 'Dr. Osama Mohamed',
    role: 'Doctor',
    department: 'Applied Physics & Engineering',
    courseCode: 'PHY211',
    courseTitle: 'Physics II',
    courseImage: COURSE_IMAGE_BY_CODE.PHY211,
    email: 'dr.osama.mohamed@gmail.com',
    office: 'Building A – Office 305',
    officeHours: 'Mon & Tue • 11:00 AM – 01:00 PM',
  },
  {
    id: 'DR-104',
    name: 'Dr. Marwa Mostafa',
    role: 'Doctor',
    department: 'University Requirements',
    courseCode: 'UC1',
    courseTitle: 'Critical Thinking',
    courseImage: COURSE_IMAGE_BY_CODE.UC1,
    email: 'dr.marwa.mostafa@gmail.com',
    office: 'Building E – Office 108',
    officeHours: 'Wed • 01:00 PM – 03:00 PM',
  },
  {
    id: 'DR-105',
    name: 'Dr. Nehal Fawzy',
    role: 'Doctor',
    department: 'Environmental & Sustainability Studies',
    courseCode: 'UC2',
    courseTitle: 'Climate Change',
    courseImage: COURSE_IMAGE_BY_CODE.UC2,
    email: 'dr.nehal.fawzy@gmail.com',
    office: 'Building E – Office 114',
    officeHours: 'Mon & Thu • 01:00 PM – 02:30 PM',
  },
];

export const FACULTY_TAS: FacultyMemberProfile[] = [
  {
    id: 'TA-201',
    name: 'Eng. Ehab Ashraf',
    role: 'Teaching Assistant',
    department: 'Computer Science & IT',
    courseCode: 'CIT014',
    courseTitle: 'Structured Programming Lab',
    courseImage: COURSE_IMAGE_BY_CODE.CIT014,
    email: 'eng.ehab.ashraf@gmail.com',
    office: 'Building A – Lab Hub A-225',
    officeHours: 'Sun & Tue • 01:00 PM – 03:00 PM',
    assignedGroups: ['C1', 'C2', 'C3'],
  },
  {
    id: 'TA-202',
    name: 'Eng. Youssef El-Sayed',
    role: 'Teaching Assistant',
    department: 'Basic Sciences & Mathematics',
    courseCode: 'MAT111',
    courseTitle: 'Mathematics I Tutorials',
    courseImage: COURSE_IMAGE_BY_CODE.MAT111,
    email: 'eng.youssef.elsayed@gmail.com',
    office: 'Building A – Room A-106',
    officeHours: 'Tue & Wed • 11:00 AM – 01:00 PM',
    assignedGroups: ['A1', 'A2', 'C2'],
  },
  {
    id: 'TA-203',
    name: 'Eng. Mahmoud Khaled',
    role: 'Teaching Assistant',
    department: 'Applied Physics Labs',
    courseCode: 'PHY211',
    courseTitle: 'Physics II Lab',
    courseImage: COURSE_IMAGE_BY_CODE.PHY211,
    email: 'eng.mahmoud.khaled@gmail.com',
    office: 'Building A – Lab A-223',
    officeHours: 'Mon & Wed • 11:00 AM – 01:00 PM',
    assignedGroups: ['B1', 'B2', 'C2'],
  },
  {
    id: 'TA-204',
    name: 'Eng. Nourhan Tarek',
    role: 'Teaching Assistant',
    department: 'University Requirements',
    courseCode: 'UC1',
    courseTitle: 'Critical Thinking Seminars',
    courseImage: COURSE_IMAGE_BY_CODE.UC1,
    email: 'eng.nourhan.tarek@gmail.com',
    office: 'Building E – Seminar Room 2',
    officeHours: 'Wed • 01:00 PM – 03:00 PM',
    assignedGroups: ['A3', 'B3', 'C2'],
  },
  {
    id: 'TA-205',
    name: 'Eng. Menna Matter',
    role: 'Teaching Assistant',
    department: 'Environmental & Sustainability Studies',
    courseCode: 'UC2',
    courseTitle: 'Climate Change Workshops',
    courseImage: COURSE_IMAGE_BY_CODE.UC2,
    email: 'eng.menna.matter@gmail.com',
    office: 'Building E – Room 1',
    officeHours: 'Mon & Thu • 12:00 PM – 02:00 PM',
    assignedGroups: ['A4', 'C1', 'C2'],
  },
  {
    id: 'TA-206',
    name: 'Eng. Karim Mansour',
    role: 'Teaching Assistant',
    department: 'Computer Science & IT',
    courseCode: 'CIT014',
    courseTitle: 'Structured Programming Lab',
    courseImage: COURSE_IMAGE_BY_CODE.CIT014,
    email: 'eng.karim.mansour@gmail.com',
    office: 'Building C – Lab C-108',
    officeHours: 'Sun & Thu • 11:00 AM – 01:00 PM',
    assignedGroups: ['A1', 'B1', 'C2'],
  },
  {
    id: 'TA-207',
    name: 'Eng. Salma Abdelrahman',
    role: 'Teaching Assistant',
    department: 'Applied Physics Labs',
    courseCode: 'PHY211',
    courseTitle: 'Physics II Lab',
    courseImage: COURSE_IMAGE_BY_CODE.PHY211,
    email: 'eng.salma.abdelrahman@gmail.com',
    office: 'Building A – Lab A-221',
    officeHours: 'Mon & Thu • 11:00 AM – 01:00 PM',
    assignedGroups: ['B3', 'C2', 'C3'],
  },
];

export function resolveFacultyMember(
  role: 'Doctor' | 'Teaching Assistant',
  enteredId?: string
): FacultyMemberProfile {
  const pool = role === 'Doctor' ? FACULTY_DOCTORS : FACULTY_TAS;
  const cleaned = (enteredId || '').trim().toLowerCase();
  if (!cleaned) return pool[0];

  const byId = pool.find(
    (m) =>
      m.id.toLowerCase() === cleaned ||
      (m.id.replace(/\D/g, '') === cleaned.replace(/\D/g, '') &&
        cleaned.replace(/\D/g, '').length > 0)
  );
  if (byId) return byId;

  const byCourse = pool.find((m) => m.courseCode.toLowerCase() === cleaned);
  if (byCourse) return byCourse;

  return pool[0];
}
