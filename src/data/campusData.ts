import chocBiscuitsImg from '../assets/images/choc_biscuits_1794862332086.jpg';
import plainBiscuitsImg from '../assets/images/plain_biscuits_1794862333033.jpg';
import chipsyPacksImg from '../assets/images/chipsy_packs_1794862332432.jpg';
import savoryCrepeImg from '../assets/images/savory_crepe_1794862333220.jpg';
import cheeseSandwichImg from '../assets/images/cheese_sandwich_1794862333634.jpg';
import frenchFriesImg from '../assets/images/french_fries_1794862334360.jpg';
import icedLatteImg from '../assets/images/iced_latte_1794862334543.jpg';
import icedMochaImg from '../assets/images/iced_mocha_1794862334171.jpg';
import icedMatchaImg from '../assets/images/iced_matcha_1794862335477.jpg';
import twistSodaImg from '../assets/images/twist_soda_1794862334562.jpg';
import redbullCanImg from '../assets/images/redbull_can_1794862335103.jpg';
import assortedJuiceImg from '../assets/images/assorted_juice_1794862335863.jpg';
import mineralWaterImg from '../assets/images/mineral_water_1794862335819.jpg';

export type DayName = 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday';

export type SessionAttendanceStatus = 'attended' | 'absent' | 'upcoming';

export interface ScheduleSession {
  id: string;
  day: DayName;
  startTime: string;
  endTime: string;
  type: 'Lecture' | 'Lab' | 'Practical' | 'Tutorial' | 'Activity';
  code: string;
  title: string;
  instructor: string;
  location: string;
  attended: boolean;
  attendanceStatus: SessionAttendanceStatus;
}

export interface CourseAttendance {
  code: string;
  title: string;
  attendedCount: number;
  totalCount: number;
  instructor: string;
}

export interface LectureMaterial {
  id: string;
  courseCode: string;
  courseTitle: string;
  week: string;
  topic: string;
  pages: number;
  updatedAt: string;
  fileName: string;
  fileSize: string;
  summary: string;
  keyPoints: string[];
}

export interface AssignmentItem {
  id: string;
  courseCode: string;
  title: string;
  dueDate: string;
  deadline: string;
  fileName: string;
  fileSize: string;
  status: 'Pending' | 'Submitted';
  score?: string;
  feedback?: string;
  submittedFileName?: string;
  submittedFileSize?: string;
  description: string;
  targetGroups?: string[];
}

export type CafeteriaCategory = 'All' | 'Hot Meals' | 'Sandwiches' | 'Beverages' | 'Snacks';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  calories: number;
  category: Exclude<CafeteriaCategory, 'All'>;
  description: string;
  image: string;
  available?: boolean;
}

export interface PadelCourt {
  id: string;
  name: string;
  surface: string;
  lighting: string;
}

export interface PadelTimeSlot {
  id: string;
  startLabel: string;
  endLabel: string;
  period: 'Morning' | 'Afternoon' | 'Late';
  hour24: number;
  minute: number;
}

export interface PadelReservation {
  key: string;
  courtName: string;
  slot: PadelTimeSlot;
  playerCount: 2 | 3 | 4;
  playerIds: string[];
  status: 'Booked' | 'Active' | 'Paused' | 'Completed';
  remainingSeconds: number;
  timerEndsAt?: number;
  isOtherGroup?: boolean;
}

export interface CampusEvent {
  id: string;
  title: string;
  category: 'Tech Talk' | 'Sports' | 'Concert' | 'Club' | 'Wellness';
  date: string;
  time: string;
  location: string;
  organizer: string;
  driveFormUrl: string;
  description: string;
  highlights: string[];
}

export type CampusMapLayer = 'site-plan' | 'aerial-3d';

export interface CampusBuilding {
  id: string;
  code: string;
  name: string;
  category: 'Academic' | 'Library' | 'Sports' | 'Wellbeing' | 'Facilities';
  mapLayer: CampusMapLayer;
  walkTime: string;
  hours: string;
  description: string;
  x: number;
  y: number;
}

export interface CampusNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
}

export interface OutlookMessage {
  id: string;
  sender: string;
  senderEmail: string;
  subject: string;
  preview: string;
  body: string;
  time: string;
  category: 'Academic' | 'Campus' | 'Events';
  unread: boolean;
}

export const DAYS_OF_WEEK: DayName[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
];

export const INITIAL_SCHEDULE: ScheduleSession[] = [
  {
    id: 'sun-1',
    day: 'Sunday',
    startTime: '09:00 AM',
    endTime: '11:00 AM',
    type: 'Lecture',
    code: 'CIT014',
    title: 'Structure Programming',
    instructor: 'Dr. Ashraf Deraz',
    location: 'Building C – Room (001)',
    attended: true,
    attendanceStatus: 'attended',
  },
  {
    id: 'sun-2',
    day: 'Sunday',
    startTime: '02:00 PM',
    endTime: '04:00 PM',
    type: 'Lecture',
    code: 'MAT111',
    title: 'Mathematics I',
    instructor: 'Dr. Hany Nasry',
    location: 'Building C – Room (001)',
    attended: true,
    attendanceStatus: 'attended',
  },
  {
    id: 'mon-1',
    day: 'Monday',
    startTime: '09:00 AM',
    endTime: '11:00 AM',
    type: 'Lecture',
    code: 'PHY211',
    title: 'Physics II',
    instructor: 'Dr. Osama Mohamed',
    location: 'Building C – Room (001)',
    attended: true,
    attendanceStatus: 'attended',
  },
  {
    id: 'mon-2',
    day: 'Monday',
    startTime: '11:00 AM',
    endTime: '01:00 PM',
    type: 'Lecture',
    code: 'UC2',
    title: 'Climate Change',
    instructor: 'Dr. Nehal Fawzy + Support (Menna Matter & Mohamed Bahgat)',
    location: 'Building E – Room (1)',
    attended: true,
    attendanceStatus: 'attended',
  },
  {
    id: 'mon-3',
    day: 'Monday',
    startTime: '01:00 PM',
    endTime: '02:00 PM',
    type: 'Activity',
    code: 'CAMPUS',
    title: 'CAMPUS Life & Student Activities',
    instructor: 'Student Activities',
    location: 'University Campus',
    attended: false,
    attendanceStatus: 'upcoming',
  },
  {
    id: 'mon-4',
    day: 'Monday',
    startTime: '02:00 PM',
    endTime: '04:00 PM',
    type: 'Lab',
    code: 'PHY211',
    title: 'Physics II',
    instructor: 'Eng. Mahmoud Khaled & Eng. Eman Ashraf',
    location: 'Building A – Room (A-223)',
    attended: false,
    attendanceStatus: 'absent',
  },
  {
    id: 'tue-1',
    day: 'Tuesday',
    startTime: '11:00 AM',
    endTime: '01:00 PM',
    type: 'Lab',
    code: 'CIT014',
    title: 'Structured Programming',
    instructor: 'Eng. Ehab Ashraf & Eng. Radwa Taher',
    location: 'Building A – Room (A-225)',
    attended: true,
    attendanceStatus: 'attended',
  },
  {
    id: 'tue-2',
    day: 'Tuesday',
    startTime: '01:00 PM',
    endTime: '02:00 PM',
    type: 'Practical',
    code: 'CIT014',
    title: 'Project (Structural Programming)',
    instructor: 'Dr. Khaled',
    location: 'C2 – Room (2)',
    attended: false,
    attendanceStatus: 'absent',
  },
  {
    id: 'wed-1',
    day: 'Wednesday',
    startTime: '11:00 AM',
    endTime: '01:00 PM',
    type: 'Lecture',
    code: 'UC1',
    title: 'Critical Thinking',
    instructor: 'Dr. Marwa Mostafa',
    location: 'Building C – Room (001)',
    attended: false,
    attendanceStatus: 'upcoming',
  },
  {
    id: 'wed-3',
    day: 'Wednesday',
    startTime: '02:00 PM',
    endTime: '04:00 PM',
    type: 'Tutorial',
    code: 'MAT111',
    title: 'Mathematics I',
    instructor: 'Eng. Menna Matter & Eng. Eman Safwat',
    location: 'Building A – Room (A106)',
    attended: false,
    attendanceStatus: 'upcoming',
  },
];

export const COURSE_ATTENDANCE: CourseAttendance[] = [
  {
    code: 'CIT014',
    title: 'Structure Programming',
    attendedCount: 11,
    totalCount: 12,
    instructor: 'Dr. Ashraf Deraz',
  },
  {
    code: 'MAT111',
    title: 'Mathematics I',
    attendedCount: 10,
    totalCount: 12,
    instructor: 'Dr. Hany Nasry',
  },
  {
    code: 'PHY211',
    title: 'Physics II',
    attendedCount: 9,
    totalCount: 10,
    instructor: 'Dr. Osama Mohamed',
  },
  {
    code: 'UC1',
    title: 'Critical Thinking',
    attendedCount: 6,
    totalCount: 8,
    instructor: 'Dr. Marwa Mostafa',
  },
  {
    code: 'UC2',
    title: 'Climate Change',
    attendedCount: 7,
    totalCount: 8,
    instructor: 'Dr. Nehal Fawzy',
  },
];

export const LECTURE_MATERIALS: LectureMaterial[] = [
  {
    id: 'lec-1',
    courseCode: 'CIT014',
    courseTitle: 'Structure Programming',
    week: 'Lecture 1 · Sunday 09:00 AM',
    topic: 'Control Flow, Functions & Modular Decomposition',
    pages: 28,
    updatedAt: 'Nov 02',
    fileName: 'CIT014_Lec1_ControlFlow_Functions.pdf',
    fileSize: '2.1 MB',
    summary: 'Covers structured programming constructs, function call stacks, pass-by-value vs pass-by-reference, and header organization.',
    keyPoints: [
      'Conditional branching & loop invariants',
      'Function prototypes and scope lifetime',
      'Clean modular program design',
    ],
  },
  {
    id: 'lec-2',
    courseCode: 'CIT014',
    courseTitle: 'Structure Programming',
    week: 'Lecture 2 · Sunday 09:00 AM',
    topic: 'Arrays, Pointers & Memory Addressing',
    pages: 32,
    updatedAt: 'Nov 09',
    fileName: 'CIT014_Lec2_Arrays_Pointers.pdf',
    fileSize: '2.6 MB',
    summary: 'Explains contiguous array storage, pointer arithmetic, string handling, and debugging common memory bugs.',
    keyPoints: [
      'Pointer dereferencing and address-of operator',
      '2D arrays and row-major memory layout',
      'Null-terminated strings and bounds safety',
    ],
  },
  {
    id: 'lec-3',
    courseCode: 'CIT014',
    courseTitle: 'Structure Programming',
    week: 'Lab & Practical · Tuesday',
    topic: 'Structs, File I/O & Structural Programming Project Guide',
    pages: 24,
    updatedAt: 'Today, 08:30',
    fileName: 'CIT014_Lab_Structs_Project.pdf',
    fileSize: '1.9 MB',
    summary: 'Hands-on guide for Building A (A-225) lab exercises and Dr. Khaled project milestones in C2 – Room (2).',
    keyPoints: [
      'Defining composite structs and nested records',
      'Sequential & binary file reading/writing',
      'Group C2 project architecture checklist',
    ],
  },
  {
    id: 'lec-4',
    courseCode: 'MAT111',
    courseTitle: 'Mathematics I',
    week: 'Lecture 1 · Sunday 02:00 PM',
    topic: 'Limits, Continuity & Differentiation Rules',
    pages: 26,
    updatedAt: 'Nov 05',
    fileName: 'MAT111_Lec1_Limits_Derivatives.pdf',
    fileSize: '2.0 MB',
    summary: 'Rigorous foundations of limits, L’Hôpital’s rule, implicit differentiation, and tangent approximations.',
    keyPoints: [
      'Epsilon-delta intuition & limit laws',
      'Chain rule and implicit derivatives',
      'Related rates problem solving',
    ],
  },
  {
    id: 'lec-5',
    courseCode: 'MAT111',
    courseTitle: 'Mathematics I',
    week: 'Tutorial · Wednesday 02:00 PM',
    topic: 'Optimization, Curve Sketching & Integration Intro',
    pages: 22,
    updatedAt: 'Nov 12',
    fileName: 'MAT111_Tutorial_Optimization.pdf',
    fileSize: '1.7 MB',
    summary: 'Worked tutorial sheet for Building A (A106) with Eng. Menna Matter & Eng. Eman Safwat.',
    keyPoints: [
      'First & second derivative tests for extrema',
      'Mean Value Theorem applications',
      'Riemann sums and definite integrals',
    ],
  },
  {
    id: 'lec-6',
    courseCode: 'PHY211',
    courseTitle: 'Physics II',
    week: 'Lecture 1 · Monday 09:00 AM',
    topic: 'Electrostatics, Gauss’s Law & Electric Potential',
    pages: 29,
    updatedAt: 'Nov 04',
    fileName: 'PHY211_Lec1_Electrostatics.pdf',
    fileSize: '2.4 MB',
    summary: 'Coulomb’s law, electric field flux, Gaussian surfaces, and electrostatic potential energy.',
    keyPoints: [
      'Continuous charge distributions',
      'Gauss’s Law symmetry cases',
      'Equipotential surfaces and field gradients',
    ],
  },
  {
    id: 'lec-7',
    courseCode: 'PHY211',
    courseTitle: 'Physics II',
    week: 'Lab · Monday 02:00 PM',
    topic: 'DC Circuits, Kirchhoff’s Rules & Oscilloscope Lab',
    pages: 20,
    updatedAt: 'Nov 11',
    fileName: 'PHY211_Lab_Circuits_Manual.pdf',
    fileSize: '1.8 MB',
    summary: 'Lab manual for Building A (A-223) covering Wheatstone bridge, RC time constants, and multimeter diagnostics.',
    keyPoints: [
      'Kirchhoff voltage and current loops',
      'RC charging and discharging curves',
      'Error propagation in lab measurements',
    ],
  },
  {
    id: 'lec-8',
    courseCode: 'UC1',
    courseTitle: 'Critical Thinking',
    week: 'Lecture · Wednesday 11:00 AM',
    topic: 'Academic Communication & Critical Thinking',
    pages: 21,
    updatedAt: 'Nov 06',
    fileName: 'UC1_Critical_Thinking_Slides.pdf',
    fileSize: '1.5 MB',
    summary: 'Dr. Marwa Mostafa lecture notes on structured argumentation, technical writing, and source evaluation.',
    keyPoints: [
      'Deductive vs inductive reasoning',
      'Avoiding logical fallacies in technical reports',
      'Executive summary structure',
    ],
  },
  {
    id: 'lec-9',
    courseCode: 'UC2',
    courseTitle: 'Climate Change',
    week: 'Lecture · Monday 11:00 AM',
    topic: 'Sustainability, Renewable Energy & Climate Action',
    pages: 23,
    updatedAt: 'Nov 10',
    fileName: 'UC2_Climate_Change_Slides.pdf',
    fileSize: '1.6 MB',
    summary: 'Prepared by Dr. Nehal Fawzy with Menna Matter & Mohamed Bahgat for Building E (Room 1).',
    keyPoints: [
      'Engineering & computing ethical codes',
      'Collaborative role distribution in student teams',
      'Presentation & conflict-resolution skills',
    ],
  },
];

export const INITIAL_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'asg-1',
    courseCode: 'CIT014',
    title: 'Pointer & Array Matrix Operations Lab',
    dueDate: 'Nov 18 · 23:59',
    deadline: 'Nov 18, 2026 · 23:59',
    fileName: 'CIT014_Assignment1_Pointers_Brief.pdf',
    fileSize: '1.2 MB',
    status: 'Pending',
    description: 'Implement matrix transpose, spiral traversal, and dynamic sorting functions using pointers for Group C2.',
  },
  {
    id: 'asg-2',
    courseCode: 'CIT014',
    title: 'Structural Programming Mini-Project Proposal',
    dueDate: 'Nov 24 · 23:59',
    deadline: 'Nov 24, 2026 · 23:59',
    fileName: 'CIT014_Project_Spec_C2.pdf',
    fileSize: '940 KB',
    status: 'Pending',
    description: 'Submit data structures, file schema, and module flowchart for Dr. Khaled & Building A lab review.',
  },
  {
    id: 'asg-3',
    courseCode: 'MAT111',
    title: 'Derivatives & Optimization Problem Set 2',
    dueDate: 'Nov 20 · 23:59',
    deadline: 'Nov 20, 2026 · 23:59',
    fileName: 'MAT111_Sheet2_Optimization.pdf',
    fileSize: '870 KB',
    status: 'Pending',
    description: 'Solve all 10 optimization and curve-sketching problems for Wednesday Building A (A106) tutorial.',
  },
  {
    id: 'asg-4',
    courseCode: 'PHY211',
    title: 'RC Circuit Time Constant Lab Report',
    dueDate: 'Nov 12 · Submitted',
    deadline: 'Nov 12, 2026 · 23:59',
    fileName: 'PHY211_LabReport_RCCircuit.pdf',
    fileSize: '1.1 MB',
    status: 'Submitted',
    submittedFileName: 'PHY211_RC_Report_GroupC2.pdf',
    submittedFileSize: '1.9 MB',
    description: 'Plot capacitor voltage decay curves and calculate experimental vs theoretical tau with uncertainty bounds.',
  },
  {
    id: 'asg-5',
    courseCode: 'UC1',
    title: 'Technical Argumentation Critique Essay',
    dueDate: 'Nov 08 · Submitted',
    deadline: 'Nov 08, 2026 · 23:59',
    fileName: 'UC1_Assignment1_Critique.pdf',
    fileSize: '760 KB',
    status: 'Submitted',
    score: '19 / 20',
    feedback: 'Well-structured ethical analysis with clear evidence and strong counterarguments.',
    submittedFileName: 'UC1_Critique_ShadyWaleed_C2.pdf',
    submittedFileSize: '1.3 MB',
    description: 'Analyze a computing ethics case study using structured claims, evidence, and counterarguments.',
  },
  {
    id: 'asg-6',
    courseCode: 'UC2',
    title: 'Team Collaboration Charter & Role Plan',
    dueDate: 'Nov 22 · 23:59',
    deadline: 'Nov 22, 2026 · 23:59',
    fileName: 'UC2_Team_Charter_Template.pdf',
    fileSize: '680 KB',
    status: 'Pending',
    description: 'Define team milestones, communication norms, and conflict resolution plan for Dr. Nehal Fawzy.',
  },
];

export const CAFETERIA_MENU: MenuItem[] = [
  {
    id: 'caf-1',
    name: 'Crispy Chicken Crepe',
    price: 95,
    calories: 490,
    category: 'Hot Meals',
    description: 'Golden folded crepe stuffed with crispy chicken strips, cheddar & signature sauce.',
    image: savoryCrepeImg,
  },
  {
    id: 'caf-2',
    name: 'French Fries Packet',
    price: 40,
    calories: 310,
    category: 'Hot Meals',
    description: 'Hot crispy seasoned golden potato fries served fresh with ketchup dip.',
    image: frenchFriesImg,
  },
  {
    id: 'caf-3',
    name: 'Cheese Sandwich',
    price: 45,
    calories: 340,
    category: 'Sandwiches',
    description: 'Toasted panini with White, Kiri, Roumy, or melted Cheddar cheese options.',
    image: cheeseSandwichImg,
  },
  {
    id: 'caf-4',
    name: 'Chocolate Biscuits',
    price: 25,
    calories: 210,
    category: 'Snacks',
    description: 'Crunchy chocolate-coated cocoa biscuits pack for a quick campus snack.',
    image: chocBiscuitsImg,
  },
  {
    id: 'caf-5',
    name: 'Classic Plain Biscuits',
    price: 15,
    calories: 160,
    category: 'Snacks',
    description: 'Light baked golden tea biscuits, ideal alongside coffee or matcha.',
    image: plainBiscuitsImg,
  },
  {
    id: 'caf-6',
    name: 'Chipsy (Assorted Flavors)',
    price: 15,
    calories: 240,
    category: 'Snacks',
    description: 'Salted, Cheese, Kebab, Salt & Vinegar, or Chili Lime crispy potato chips.',
    image: chipsyPacksImg,
  },
  {
    id: 'caf-7',
    name: 'Iced Latte',
    price: 75,
    calories: 150,
    category: 'Beverages',
    description: 'Double espresso shot poured over chilled milk and crystal ice.',
    image: icedLatteImg,
  },
  {
    id: 'caf-8',
    name: 'Iced Mocha',
    price: 85,
    calories: 230,
    category: 'Beverages',
    description: 'Rich espresso blended with dark chocolate syrup, cold milk, and whipped cream.',
    image: icedMochaImg,
  },
  {
    id: 'caf-9',
    name: 'Iced Matcha (Assorted Flavors)',
    price: 95,
    calories: 170,
    category: 'Beverages',
    description: 'Ceremonial matcha over oat or regular milk — Classic, Vanilla, or Strawberry.',
    image: icedMatchaImg,
  },
  {
    id: 'caf-10',
    name: 'Twist Sparkling Drink',
    price: 25,
    calories: 120,
    category: 'Beverages',
    description: 'Chilled carbonated Twist soda — Citrus Lemon-Mint or Berry Mint flavors.',
    image: twistSodaImg,
  },
  {
    id: 'caf-11',
    name: 'Red Bull Energy Drink',
    price: 55,
    calories: 110,
    category: 'Beverages',
    description: 'Ice-cold 250ml Red Bull can for focus between lectures and study sessions.',
    image: redbullCanImg,
  },
  {
    id: 'caf-12',
    name: 'Chilled Juice (Assorted Flavors)',
    price: 35,
    calories: 140,
    category: 'Beverages',
    description: 'Refreshing bottled & carton juices — Mango, Guava, Orange, or Apple.',
    image: assortedJuiceImg,
  },
  {
    id: 'caf-13',
    name: 'Mineral Water',
    price: 10,
    calories: 0,
    category: 'Beverages',
    description: 'Chilled 600ml pure natural mineral water bottle.',
    image: mineralWaterImg,
  },
];

export const PADEL_COURTS: PadelCourt[] = [
  { id: 'court-1', name: 'Campus Padel Court — East Dome', surface: 'Panoramic Pro Turf', lighting: 'LED Floodlights' },
];

function formatPadel12h(totalMinutes: number): string {
  const h24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export const PADEL_SLOTS: PadelTimeSlot[] = Array.from({ length: 32 }, (_, idx) => {
  const startTotalMins = 9 * 60 + idx * 15; // 09:00 to 16:45 (ends cleanly at 17:00)
  const endTotalMins = startTotalMins + 15;
  const hour24 = Math.floor(startTotalMins / 60);
  const minute = startTotalMins % 60;
  const id = `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const period: PadelTimeSlot['period'] =
    hour24 < 12 ? 'Morning' : hour24 < 15 ? 'Afternoon' : 'Late';

  return {
    id,
    startLabel: formatPadel12h(startTotalMins),
    endLabel: formatPadel12h(endTotalMins),
    period,
    hour24,
    minute,
  };
});

const slot1130 = PADEL_SLOTS.find((s) => s.id === '11:30')!;
const slot1430 = PADEL_SLOTS.find((s) => s.id === '14:30')!;

export const INITIAL_PADEL_RESERVATIONS: Record<string, PadelReservation> = {
  '11:30': {
    key: '11:30',
    courtName: PADEL_COURTS[0].name,
    slot: slot1130,
    playerCount: 4,
    playerIds: ['202310412', '202310889', '202410214', '202410771'],
    status: 'Booked',
    remainingSeconds: 15 * 60,
    isOtherGroup: true,
  },
  '14:30': {
    key: '14:30',
    courtName: PADEL_COURTS[0].name,
    slot: slot1430,
    playerCount: 2,
    playerIds: ['202210345', '202210618'],
    status: 'Booked',
    remainingSeconds: 15 * 60,
    isOtherGroup: true,
  },
};

export const CAMPUS_EVENTS: CampusEvent[] = [
  {
    id: 'evt-hawawi',
    title: 'Hawawi ICT',
    category: 'Tech Talk',
    date: 'Nov 28',
    time: '12:00',
    location: 'Building C – Room (001)',
    organizer: 'Huawei ICT Academy × Faculty of CS & IT',
    driveFormUrl: 'https://docs.google.com/forms/d/e/uec-hawawi-ict-2026/viewform',
    description:
      'Huawei ICT Academy orientation, cloud & networking tracks, and national competition registration.',
    highlights: [
      'Overview of Cloud, AI, and Network certification tracks',
      'Live Q&A with Huawei ICT Academy instructors',
      'Official national competition team registration guidelines',
    ],
  },
  {
    id: 'evt-meditation',
    title: 'Meditation Event',
    category: 'Wellness',
    date: 'Nov 30',
    time: '13:30',
    location: 'East Lawn Garden',
    organizer: 'UEC Student Wellbeing Club',
    driveFormUrl: 'https://docs.google.com/forms/d/e/uec-meditation-2026/viewform',
    description:
      'Guided mindfulness, breathing, and stress-relief meditation session for students before finals.',
    highlights: [
      '45-minute guided breathing & relaxation session',
      'Pre-finals focus and exam stress management tips',
      'Open lawn seating — bring a light mat or water bottle',
    ],
  },
  {
    id: 'evt-1',
    title: 'UEC Autumn Acoustic & Light Night',
    category: 'Concert',
    date: 'Nov 20',
    time: '19:00',
    location: 'Main Dome Amphitheater',
    organizer: 'UEC Student Activities Union',
    driveFormUrl: 'https://docs.google.com/forms/d/e/uec-autumn-night-2026/viewform',
    description:
      'Live student bands, campus stage lighting showcase, and food trucks at the East Lawn.',
    highlights: [
      'Performances by 4 UEC student acoustic bands',
      'Interactive architectural lighting showcase at the Main Dome',
      'Campus food trucks & student photography booths',
    ],
  },
  {
    id: 'evt-2',
    title: 'AI Systems & Edge Inference Hackathon',
    category: 'Tech Talk',
    date: 'Nov 23',
    time: '10:00',
    location: 'Building C Atrium',
    organizer: 'CS & AI Innovation Society',
    driveFormUrl: 'https://docs.google.com/forms/d/e/uec-ai-hackathon-2026/viewform',
    description:
      '24-hour CS & IT student sprint building real-time embedded and mobile AI tools.',
    highlights: [
      'Teams of 2–4 students across CS & AI cohorts',
      'Mentorship hours with faculty & industry engineers',
      'Demo day pitches & certificates for participating teams',
    ],
  },
  {
    id: 'evt-3',
    title: 'Inter-Faculty Padel Championship',
    category: 'Sports',
    date: 'Nov 26',
    time: '16:00',
    location: 'North Sports Complex',
    organizer: 'UEC Athletics Department',
    driveFormUrl: 'https://docs.google.com/forms/d/e/uec-padel-cup-2026/viewform',
    description: 'Doubles knockout tournament for UEC students and faculty teams.',
    highlights: [
      'Doubles bracket format across Courts 1 & 2',
      'Rackets & official match balls provided on-site',
      'Finals trophy ceremony at North Sports Complex',
    ],
  },
];

export const CAMPUS_MAP_IMAGES: Record<
  CampusMapLayer,
  { src: string; title: string; subtitle: string; aspectRatio: string }
> = {
  'aerial-3d': {
    src: '/assets/aistudio/IMG_20261117_114423_3fa6e5da.jpg',
    title: '3D Campus',
    subtitle: 'Main Dome, Buildings M & L, Padel Courts & Grounds',
    aspectRatio: '1068 / 688',
  },
  'site-plan': {
    src: '/assets/aistudio/IMG-20261117-WA0055_df7f5822.jpg',
    title: 'Site Plan (3D / 2D)',
    subtitle: 'Buildings C1–C4, L1–L2, Library, Park & Parking',
    aspectRatio: '1280 / 1024',
  },
};

export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  // -------- 3D AERIAL CAMPUS LOCATIONS --------
  {
    id: '3d-main',
    code: 'MAIN',
    name: 'University of East Capital — Main Dome',
    category: 'Academic',
    mapLayer: 'aerial-3d',
    walkTime: '1 min',
    hours: '07:30 – 22:00',
    description: 'Iconic central dome building and administrative heart along the main UEC boulevard.',
    x: 52,
    y: 45,
  },
  {
    id: '3d-m',
    code: 'BLDG M',
    name: 'Building M — North Spine Wing',
    category: 'Academic',
    mapLayer: 'aerial-3d',
    walkTime: '3 min',
    hours: '08:00 – 20:30',
    description: 'Upper campus spine building located northwest of the main dome with courtyard parking.',
    x: 39.5,
    y: 35.5,
  },
  {
    id: '3d-l',
    code: 'BLDG L',
    name: 'Building L — Academic Spine Wing',
    category: 'Academic',
    mapLayer: 'aerial-3d',
    walkTime: '2 min',
    hours: '08:00 – 20:30',
    description: 'Connected lecture and laboratory block directly adjacent to Building M and the UEC Main Dome.',
    x: 44,
    y: 38.5,
  },
  {
    id: '3d-sign',
    code: 'UEC',
    name: 'UEC Campus Landmark Sign',
    category: 'Facilities',
    mapLayer: 'aerial-3d',
    walkTime: '2 min',
    hours: 'Open 24h',
    description: 'Official University of East Capital plaza landmark overlooking the main boulevard and courts.',
    x: 68,
    y: 40,
  },
  {
    id: '3d-padel',
    code: 'PADEL',
    name: 'Campus Padel Courts',
    category: 'Sports',
    mapLayer: 'aerial-3d',
    walkTime: '3 min',
    hours: '09:00 – 17:00',
    description: 'Blue panoramic turf padel courts integrated along the eastern campus courtyard.',
    x: 68,
    y: 47,
  },
  {
    id: '3d-net',
    code: 'NET',
    name: 'Outdoor Sports Practice Net',
    category: 'Sports',
    mapLayer: 'aerial-3d',
    walkTime: '4 min',
    hours: '09:00 – 18:00',
    description: 'Enclosed multi-sport training net and warm-up zone east of the Padel courts.',
    x: 79,
    y: 50,
  },
  {
    id: '3d-helipad',
    code: 'FIELD',
    name: 'Helipads / Open Sports Field',
    category: 'Sports',
    mapLayer: 'aerial-3d',
    walkTime: '4 min',
    hours: '07:00 – 21:00',
    description: 'Wide open multipurpose athletics field and designated campus helipad clearing.',
    x: 17.5,
    y: 56,
  },
  {
    id: '3d-solar',
    code: 'SOLAR',
    name: 'Campus Solar Energy Field',
    category: 'Facilities',
    mapLayer: 'aerial-3d',
    walkTime: '3 min',
    hours: 'Restricted Access',
    description: 'On-campus photovoltaic solar array supplying clean renewable power to campus facilities.',
    x: 33,
    y: 59,
  },
  {
    id: '3d-tower',
    code: 'TOWER',
    name: 'Campus Telecom Cell Tower',
    category: 'Facilities',
    mapLayer: 'aerial-3d',
    walkTime: '3 min',
    hours: 'Service Zone',
    description: 'Dedicated high-speed 5G & campus wireless communications mast south of the solar array.',
    x: 35.5,
    y: 67.5,
  },
  {
    id: '3d-workshop',
    code: 'WORK',
    name: 'Blue-Roof Engineering Workshop',
    category: 'Facilities',
    mapLayer: 'aerial-3d',
    walkTime: '3 min',
    hours: '08:30 – 17:30',
    description: 'Hands-on fabrication hall, hardware prototyping bay, and mechanical workshops.',
    x: 56,
    y: 70,
  },
  {
    id: '3d-garage',
    code: 'GARAGE',
    name: 'Garage & Campus Service Building',
    category: 'Facilities',
    mapLayer: 'aerial-3d',
    walkTime: '5 min',
    hours: '07:00 – 20:00',
    description: 'Fleet maintenance bays, campus shuttle garage, and logistics service buildings.',
    x: 81.5,
    y: 86,
  },

  // -------- SITE PLAN LOCATIONS --------
  {
    id: 'sp-c1',
    code: 'C1',
    name: 'Building C1 — Lecture & Engineering Wing',
    category: 'Academic',
    mapLayer: 'site-plan',
    walkTime: '2 min',
    hours: '07:30 – 21:00',
    description: 'West campus academic block housing large lecture theaters and engineering studios adjacent to Campus Park.',
    x: 9.5,
    y: 44,
  },
  {
    id: 'sp-c2',
    code: 'C2',
    name: 'Building C2 — CS & IT (Group C2 Hub)',
    category: 'Academic',
    mapLayer: 'site-plan',
    walkTime: '1 min',
    hours: '07:30 – 21:30',
    description: 'Central Computer Science & IT rooms including C2 – Room (2), CIT014 sessions, and student project labs.',
    x: 27,
    y: 54,
  },
  {
    id: 'sp-c3',
    code: 'C3',
    name: 'Building C3 — Main Halls & Tutorials',
    category: 'Academic',
    mapLayer: 'site-plan',
    walkTime: '2 min',
    hours: '08:00 – 21:00',
    description: 'Core tutorial rooms, Mathematics I & Physics II classrooms facing the main central parking courtyard.',
    x: 45,
    y: 63,
  },
  {
    id: 'sp-c4',
    code: 'C4',
    name: 'Building C4 — Applied Sciences & Labs',
    category: 'Academic',
    mapLayer: 'site-plan',
    walkTime: '3 min',
    hours: '08:00 – 20:30',
    description: 'East academic wing dedicated to physics laboratories, practical circuits benches, and faculty offices.',
    x: 72,
    y: 60,
  },
  {
    id: 'sp-lib',
    code: 'LIB',
    name: 'UEC Central Library',
    category: 'Library',
    mapLayer: 'site-plan',
    walkTime: '2 min',
    hours: '08:00 – 22:00',
    description: 'Quiet reading halls, IEEE & digital research terminals, group study pods, and textbook reserve desk.',
    x: 44.5,
    y: 33,
  },
  {
    id: 'sp-l2',
    code: 'L2',
    name: 'L2 — Wellbeing Center',
    category: 'Wellbeing',
    mapLayer: 'site-plan',
    walkTime: '4 min',
    hours: '08:30 – 19:00',
    description: 'Student health clinic, academic advising, mindfulness workshops, and wellness support center.',
    x: 84,
    y: 37,
  },
  {
    id: 'sp-l1',
    code: 'L1',
    name: 'Building L1 — Research & Support',
    category: 'Academic',
    mapLayer: 'site-plan',
    walkTime: '4 min',
    hours: '08:00 – 20:00',
    description: 'Specialized seminar studios, TA consultation desks, and student services wing south of L2.',
    x: 84,
    y: 55,
  },
  {
    id: 'sp-park',
    code: 'PARK',
    name: 'Central Campus Park',
    category: 'Wellbeing',
    mapLayer: 'site-plan',
    walkTime: '1 min',
    hours: 'Open 24h',
    description: 'Landscaped green lawn and shaded walkways connecting C1, C2, and the Central Library.',
    x: 27,
    y: 31,
  },
  {
    id: 'sp-parking',
    code: 'P',
    name: 'Central Student & Faculty Parking',
    category: 'Facilities',
    mapLayer: 'site-plan',
    walkTime: '2 min',
    hours: '06:30 – 23:00',
    description: 'Main paved campus parking bays positioned between C3, Library, and C4 with direct gate access.',
    x: 60,
    y: 51,
  },
  {
    id: 'sp-entrance',
    code: 'GATE',
    name: 'Main Campus Entrance',
    category: 'Facilities',
    mapLayer: 'site-plan',
    walkTime: '4 min',
    hours: 'Open 24h',
    description: 'Primary vehicle and pedestrian security gate leading straight into the campus ring road.',
    x: 93,
    y: 84,
  },
];

export const INITIAL_NOTIFICATIONS: CampusNotification[] = [
  {
    id: 'not-1',
    title: 'CIT014 Project Guide Posted',
    body: 'Dr. Ashraf Deraz & Dr. Khaled shared Structural Programming project notes for Group C2.',
    time: '45m ago',
    unread: true,
  },
  {
    id: 'not-2',
    title: 'PHY211 Lab in Building A',
    body: 'Physics II Lab meets Monday 02:00 PM in Room (A-223) with Eng. Mahmoud Khaled.',
    time: '2h ago',
    unread: true,
  },
  {
    id: 'not-3',
    title: 'CAMPUS Life & Student Activities',
    body: 'Weekly Group C2 student activity slot runs Monday 01:00 PM – 02:00 PM.',
    time: 'Yesterday',
    unread: false,
  },
];

export const INITIAL_OUTLOOK_MESSAGES: OutlookMessage[] = [
  {
    id: 'mail-1',
    sender: 'Dr. Ashraf Deraz',
    senderEmail: 'dr.ashraf.deraz@gmail.com',
    subject: 'CIT014 Project Guide & Group C2 Rubric',
    preview: 'Structural Programming project guidelines and pointer matrix rubric have been posted...',
    body: 'Dear Shady, the CIT014 Structural Programming project guidelines and lab evaluation rubric for Group C2 are now available. Please review the memory safety checklist before your Building C – Room (001) session.',
    time: '10:15 AM',
    category: 'Academic',
    unread: true,
  },
  {
    id: 'mail-2',
    sender: 'UEC Student Activities',
    senderEmail: 'uec.activities@gmail.com',
    subject: 'Registration Open: Hawawi ICT & Meditation Event',
    preview: 'Reserve your free student seat for Hawawi ICT orientation and East Lawn Meditation...',
    body: 'Hello Group C2! Registration is officially open in Campus Life for two upcoming events: Hawawi ICT Academy orientation (Nov 28, Building C) and the Guided Meditation Event (Nov 30, East Lawn Garden).',
    time: '09:05 AM',
    category: 'Events',
    unread: true,
  },
  {
    id: 'mail-3',
    sender: 'Dr. Hany Nasry',
    senderEmail: 'dr.hany.nasry@gmail.com',
    subject: 'MAT111 Tutorial Sheet 4 & Office Hours (A106)',
    preview: 'Updated integration problem set and Wednesday tutorial notes with Eng. Menna Matter...',
    body: 'Please solve questions 1–8 from Tutorial Sheet 4 prior to Wednesday’s Mathematics I tutorial in Building A – Room (A106) with Eng. Menna Matter and Eng. Eman Safwat.',
    time: 'Yesterday',
    category: 'Academic',
    unread: false,
  },
  {
    id: 'mail-4',
    sender: 'Faculty of CS & IT Desk',
    senderEmail: 'uec.csit.office@gmail.com',
    subject: 'PHY211 Lab Session Confirmation — Room A-223',
    preview: 'Your Monday 02:00 PM Physics II laboratory group assignment with Eng. Mahmoud Khaled...',
    body: 'This is a confirmation for Group C2 Physics II Lab (PHY211) scheduled Monday 02:00 PM – 04:00 PM in Building A – Room (A-223). Bring your lab manual and student ID.',
    time: 'Nov 14',
    category: 'Campus',
    unread: false,
  },
];

export interface CourseSectionMaterial {
  id: string;
  title: string;
  sectionLabel: string;
  taName: string;
  schedule: string;
  room: string;
  fileName: string;
  fileSize: string;
  summary: string;
  keyPoints: string[];
}

export interface CourseQuizItem {
  id: string;
  title: string;
  topic: string;
  date: string;
  duration: string;
  status: 'Completed' | 'Upcoming';
  score?: number;
  maxScore: number;
  fileName: string;
  sessionNumber?: number;
}

export interface CourseGradeRecord {
  letter: string;
  quiz: number;
  attendance: number;
  midterm: number;
  cw: number;
  hw: number;
  finalExam: number;
}

export interface CourseAttendanceEntry {
  id: string;
  sessionTitle: string;
  type: 'Lecture' | 'Section' | 'Lab';
  date: string;
  status: 'Present' | 'Absent';
}

export interface CourseExtras {
  sections: CourseSectionMaterial[];
  quizzes: CourseQuizItem[];
  grade: CourseGradeRecord;
  attendanceLog: CourseAttendanceEntry[];
}

export const COURSE_EXTRAS_BY_CODE: Record<string, CourseExtras> = {
  CIT014: {
    sections: [
      {
        id: 'sec-cit-1',
        title: 'Section 1 — Functions, Scope & Debugging Lab',
        sectionLabel: 'Section 1 · Group C2',
        taName: 'Eng. Ehab Ashraf & Eng. Radwa Taher',
        schedule: 'Tuesday · 11:00 AM – 01:00 PM',
        room: 'Building A – Room (A-225)',
        fileName: 'CIT014_Sec1_Functions_LabSheet.pdf',
        fileSize: '1.4 MB',
        summary: 'Step-by-step C programming exercises covering call stacks, recursion tracing, and modular header compilation.',
        keyPoints: [
          'Tracing stack frames with breakpoints',
          'Pass-by-value vs pass-by-pointer lab tasks',
          'Solving 5 graded lab coding exercises',
        ],
      },
      {
        id: 'sec-cit-2',
        title: 'Section 2 — Pointers, Dynamic Arrays & Structs',
        sectionLabel: 'Section 2 · Group C2',
        taName: 'Eng. Ehab Ashraf & Eng. Radwa Taher',
        schedule: 'Tuesday · 01:00 PM – 02:00 PM',
        room: 'C2 – Room (2)',
        fileName: 'CIT014_Sec2_Pointers_Structs_Guide.pdf',
        fileSize: '1.8 MB',
        summary: 'Practical walkthrough on pointer arithmetic, 2D matrix memory allocation, and building student record structs.',
        keyPoints: [
          'Pointer-to-array traversal patterns',
          'Struct arrays & binary file storage',
          'Common segmentation fault fixes',
        ],
      },
    ],
    quizzes: [
      {
        id: 'qz-cit-1',
        title: 'Quiz 1 — Control Flow & Loops',
        topic: 'Conditionals, Nested Loops & Functions',
        date: 'Oct 26, 2026',
        duration: '20 min',
        status: 'Completed',
        score: 9,
        maxScore: 10,
        fileName: 'CIT014_Quiz1_ModelAnswers.pdf',
        sessionNumber: 4,
      },
      {
        id: 'qz-cit-2',
        title: 'Quiz 2 — Arrays & Pointers',
        topic: 'Memory Addressing, Strings & Pointer Arithmetic',
        date: 'Dec 06, 2026 · 09:30 AM',
        duration: '25 min',
        status: 'Upcoming',
        maxScore: 10,
        fileName: 'CIT014_Quiz2_RevisionSheet.pdf',
        sessionNumber: 8,
      },
    ],
    grade: {
      letter: 'A',
      quiz: 9,
      attendance: 10,
      midterm: 18,
      cw: 9,
      hw: 10,
      finalExam: 35,
    },
    attendanceLog: [
      { id: 'att-cit-1', sessionTitle: 'Lecture 6 — Structs & File I/O', type: 'Lecture', date: 'Nov 22', status: 'Present' },
      { id: 'att-cit-2', sessionTitle: 'Section 5 — Pointer Matrix Lab', type: 'Lab', date: 'Nov 17', status: 'Present' },
      { id: 'att-cit-3', sessionTitle: 'Lecture 5 — Dynamic Memory & Strings', type: 'Lecture', date: 'Nov 15', status: 'Present' },
      { id: 'att-cit-4', sessionTitle: 'Section 4 — 2D Arrays Walkthrough', type: 'Section', date: 'Nov 10', status: 'Absent' },
      { id: 'att-cit-5', sessionTitle: 'Lecture 4 — Arrays & Pointers', type: 'Lecture', date: 'Nov 08', status: 'Present' },
    ],
  },
  MAT111: {
    sections: [
      {
        id: 'sec-mat-1',
        title: 'Section 1 — Limit Laws & Continuity Sheet',
        sectionLabel: 'Tutorial 1 · Group C2',
        taName: 'Eng. Menna Matter & Eng. Eman Safwat',
        schedule: 'Wednesday · 02:00 PM – 04:00 PM',
        room: 'Building A – Room (A106)',
        fileName: 'MAT111_Sec1_Limits_WorkedProblems.pdf',
        fileSize: '1.3 MB',
        summary: 'Solved tutorial problem set on algebraic limits, squeeze theorem, and indeterminate forms.',
        keyPoints: [
          'Rationalizing radical limit expressions',
          'Trigonometric limits & L’Hôpital shortcuts',
          'Piecewise continuity classification',
        ],
      },
      {
        id: 'sec-mat-2',
        title: 'Section 2 — Implicit Differentiation & Optimization',
        sectionLabel: 'Tutorial 2 · Group C2',
        taName: 'Eng. Menna Matter & Eng. Eman Safwat',
        schedule: 'Wednesday · 02:00 PM – 04:00 PM',
        room: 'Building A – Room (A106)',
        fileName: 'MAT111_Sec2_Optimization_Sheet.pdf',
        fileSize: '1.6 MB',
        summary: 'Worked solutions for related rates, critical points, inflection analysis, and engineering optimization.',
        keyPoints: [
          'Implicit & logarithmic differentiation drills',
          'First & second derivative extrema tests',
          'Applied geometric minimization problems',
        ],
      },
    ],
    quizzes: [
      {
        id: 'qz-mat-1',
        title: 'Quiz 1 — Limits & Derivatives',
        topic: 'Continuity, Chain Rule & Tangent Lines',
        date: 'Oct 28, 2026',
        duration: '20 min',
        status: 'Completed',
        score: 8,
        maxScore: 10,
        fileName: 'MAT111_Quiz1_Solutions.pdf',
        sessionNumber: 4,
      },
      {
        id: 'qz-mat-2',
        title: 'Quiz 2 — Curve Sketching & Integrals',
        topic: 'Extrema, Mean Value Theorem & Riemann Sums',
        date: 'Dec 09, 2026 · 02:15 PM',
        duration: '25 min',
        status: 'Upcoming',
        maxScore: 10,
        fileName: 'MAT111_Quiz2_PracticePack.pdf',
        sessionNumber: 8,
      },
    ],
    grade: {
      letter: 'A-',
      quiz: 8,
      attendance: 10,
      midterm: 17,
      cw: 9,
      hw: 9,
      finalExam: 34,
    },
    attendanceLog: [
      { id: 'att-mat-1', sessionTitle: 'Tutorial 5 — Optimization Problems', type: 'Section', date: 'Nov 25', status: 'Present' },
      { id: 'att-mat-2', sessionTitle: 'Lecture 5 — Integration Introduction', type: 'Lecture', date: 'Nov 22', status: 'Present' },
      { id: 'att-mat-3', sessionTitle: 'Tutorial 4 — Curve Sketching', type: 'Section', date: 'Nov 18', status: 'Present' },
      { id: 'att-mat-4', sessionTitle: 'Lecture 4 — Related Rates', type: 'Lecture', date: 'Nov 15', status: 'Absent' },
      { id: 'att-mat-5', sessionTitle: 'Tutorial 3 — Chain & Implicit Rules', type: 'Section', date: 'Nov 11', status: 'Present' },
    ],
  },
  PHY211: {
    sections: [
      {
        id: 'sec-phy-1',
        title: 'Section 1 — Gauss’s Law & Electric Field Mapping',
        sectionLabel: 'Lab & Section 1 · Group C2',
        taName: 'Eng. Mahmoud Khaled & Eng. Eman Ashraf',
        schedule: 'Monday · 02:00 PM – 04:00 PM',
        room: 'Building A – Room (A-223)',
        fileName: 'PHY211_Sec1_GaussLaw_Problems.pdf',
        fileSize: '1.5 MB',
        summary: 'Guided problem-solving and bench experiment mapping equipotential lines around dipole conductors.',
        keyPoints: [
          'Spherical & cylindrical Gaussian symmetries',
          'Equipotential surface plotting in lab',
          'Experimental uncertainty propagation',
        ],
      },
      {
        id: 'sec-phy-2',
        title: 'Section 2 — Kirchhoff Loops & RC Oscilloscope Lab',
        sectionLabel: 'Lab & Section 2 · Group C2',
        taName: 'Eng. Mahmoud Khaled & Eng. Eman Ashraf',
        schedule: 'Monday · 02:00 PM – 04:00 PM',
        room: 'Building A – Room (A-223)',
        fileName: 'PHY211_Sec2_RCCircuits_LabGuide.pdf',
        fileSize: '1.9 MB',
        summary: 'Hands-on breadboard circuit assembly measuring capacitor time constant tau via digital oscilloscope.',
        keyPoints: [
          'Multi-loop KVL/KCL matrix solving',
          'Measuring RC charging/discharging curves',
          'Multimeter calibration & safety checks',
        ],
      },
    ],
    quizzes: [
      {
        id: 'qz-phy-1',
        title: 'Quiz 1 — Electrostatics & Flux',
        topic: 'Coulomb’s Law, Electric Field & Gauss’s Law',
        date: 'Nov 02, 2026',
        duration: '20 min',
        status: 'Completed',
        score: 8,
        maxScore: 10,
        fileName: 'PHY211_Quiz1_Key.pdf',
        sessionNumber: 4,
      },
      {
        id: 'qz-phy-2',
        title: 'Quiz 2 — DC Circuits & Magnetism',
        topic: 'Kirchhoff Rules, RC Circuits & Lorentz Force',
        date: 'Dec 07, 2026 · 09:30 AM',
        duration: '25 min',
        status: 'Upcoming',
        maxScore: 10,
        fileName: 'PHY211_Quiz2_FormulaSheet.pdf',
        sessionNumber: 8,
      },
    ],
    grade: {
      letter: 'B+',
      quiz: 8,
      attendance: 9,
      midterm: 16,
      cw: 8,
      hw: 8,
      finalExam: 33,
    },
    attendanceLog: [
      { id: 'att-phy-1', sessionTitle: 'Lab 5 — RC Time Constant Measurement', type: 'Lab', date: 'Nov 23', status: 'Present' },
      { id: 'att-phy-2', sessionTitle: 'Lecture 5 — Magnetic Fields & Coils', type: 'Lecture', date: 'Nov 23', status: 'Present' },
      { id: 'att-phy-3', sessionTitle: 'Lab 4 — Wheatstone Bridge', type: 'Lab', date: 'Nov 16', status: 'Absent' },
      { id: 'att-phy-4', sessionTitle: 'Lecture 4 — DC Circuits & Kirchhoff', type: 'Lecture', date: 'Nov 16', status: 'Present' },
      { id: 'att-phy-5', sessionTitle: 'Lecture 3 — Electric Potential', type: 'Lecture', date: 'Nov 09', status: 'Present' },
    ],
  },
  UC1: {
    sections: [
      {
        id: 'sec-uc1-1',
        title: 'Section 1 — Logical Fallacies & Argument Mapping',
        sectionLabel: 'Workshop 1 · Group C2',
        taName: 'Dr. Marwa Mostafa — Seminar Support',
        schedule: 'Wednesday · 11:00 AM – 01:00 PM',
        room: 'Building C – Room (001)',
        fileName: 'UC1_Sec1_ArgumentMapping_Worksheet.pdf',
        fileSize: '1.1 MB',
        summary: 'Interactive case analysis identifying hidden assumptions, cognitive biases, and deductive validity.',
        keyPoints: [
          'Mapping premises to conclusions visually',
          'Spotting strawman & ad hominem fallacies',
          'Peer debate & evidence evaluation rubric',
        ],
      },
      {
        id: 'sec-uc1-2',
        title: 'Section 2 — Technical Critique & Research Writing',
        sectionLabel: 'Workshop 2 · Group C2',
        taName: 'Dr. Marwa Mostafa — Seminar Support',
        schedule: 'Wednesday · 11:00 AM – 01:00 PM',
        room: 'Building C – Room (001)',
        fileName: 'UC1_Sec2_Critique_Template.pdf',
        fileSize: '980 KB',
        summary: 'Structuring concise academic critiques, evaluating scholarly sources, and writing executive summaries.',
        keyPoints: [
          'CRAAP source reliability framework',
          'Counterargument synthesis techniques',
          'Citation & academic integrity checklist',
        ],
      },
    ],
    quizzes: [
      {
        id: 'qz-uc1-1',
        title: 'Quiz 1 — Reasoning & Fallacies',
        topic: 'Deductive vs Inductive Logic & Bias Detection',
        date: 'Nov 04, 2026',
        duration: '15 min',
        status: 'Completed',
        score: 9,
        maxScore: 10,
        fileName: 'UC1_Quiz1_Review.pdf',
        sessionNumber: 4,
      },
      {
        id: 'qz-uc1-2',
        title: 'Quiz 2 — Evidence & Case Evaluation',
        topic: 'Argument Structure & Critical Reading',
        date: 'Dec 09, 2026 · 11:30 AM',
        duration: '20 min',
        status: 'Upcoming',
        maxScore: 10,
        fileName: 'UC1_Quiz2_StudyGuide.pdf',
        sessionNumber: 8,
      },
    ],
    grade: {
      letter: 'A-',
      quiz: 9,
      attendance: 9,
      midterm: 17,
      cw: 8,
      hw: 9,
      finalExam: 34,
    },
    attendanceLog: [
      { id: 'att-uc1-1', sessionTitle: 'Lecture 5 — Source Evaluation', type: 'Lecture', date: 'Nov 25', status: 'Present' },
      { id: 'att-uc1-2', sessionTitle: 'Workshop 4 — Ethics Case Debate', type: 'Section', date: 'Nov 18', status: 'Present' },
      { id: 'att-uc1-3', sessionTitle: 'Lecture 4 — Cognitive Biases', type: 'Lecture', date: 'Nov 11', status: 'Absent' },
      { id: 'att-uc1-4', sessionTitle: 'Lecture 3 — Logical Fallacies', type: 'Lecture', date: 'Nov 04', status: 'Present' },
    ],
  },
  UC2: {
    sections: [
      {
        id: 'sec-uc2-1',
        title: 'Section 1 — Carbon Footprint & Clean Energy Lab',
        sectionLabel: 'Workshop 1 · Group C2',
        taName: 'Eng. Menna Matter & Eng. Mohamed Bahgat',
        schedule: 'Monday · 11:00 AM – 01:00 PM',
        room: 'Building E – Room (1)',
        fileName: 'UC2_Sec1_CarbonFootprint_Activity.pdf',
        fileSize: '1.2 MB',
        summary: 'Practical team calculation of campus energy usage, solar offset modeling, and greenhouse gas metrics.',
        keyPoints: [
          'Calculating CO2e emissions per energy source',
          'Solar & wind renewable grid comparison',
          'Campus sustainability action proposal',
        ],
      },
      {
        id: 'sec-uc2-2',
        title: 'Section 2 — Water Cycle, Resilience & Policy Brief',
        sectionLabel: 'Workshop 2 · Group C2',
        taName: 'Eng. Menna Matter & Eng. Mohamed Bahgat',
        schedule: 'Monday · 11:00 AM – 01:00 PM',
        room: 'Building E – Room (1)',
        fileName: 'UC2_Sec2_ClimateResilience_Brief.pdf',
        fileSize: '1.4 MB',
        summary: 'Analyzing regional water security, climate adaptation strategies, and urban green infrastructure.',
        keyPoints: [
          'Water conservation & circular reuse systems',
          'Heat-island mitigation in modern campuses',
          'Preparing Group C2 final policy presentation',
        ],
      },
    ],
    quizzes: [
      {
        id: 'qz-uc2-1',
        title: 'Quiz 1 — Climate Science Fundamentals',
        topic: 'Greenhouse Effect, Carbon Cycle & Global Warming',
        date: 'Nov 02, 2026',
        duration: '15 min',
        status: 'Completed',
        score: 8,
        maxScore: 10,
        fileName: 'UC2_Quiz1_Answers.pdf',
        sessionNumber: 4,
      },
      {
        id: 'qz-uc2-2',
        title: 'Quiz 2 — Renewable Energy & Sustainability',
        topic: 'Clean Transition, Paris Targets & Adaptation',
        date: 'Dec 07, 2026 · 11:30 AM',
        duration: '20 min',
        status: 'Upcoming',
        maxScore: 10,
        fileName: 'UC2_Quiz2_PrepNotes.pdf',
        sessionNumber: 8,
      },
    ],
    grade: {
      letter: 'B+',
      quiz: 8,
      attendance: 9,
      midterm: 15,
      cw: 8,
      hw: 8,
      finalExam: 33,
    },
    attendanceLog: [
      { id: 'att-uc2-1', sessionTitle: 'Lecture 5 — Renewable Energy Systems', type: 'Lecture', date: 'Nov 23', status: 'Present' },
      { id: 'att-uc2-2', sessionTitle: 'Workshop 4 — Carbon Footprint Audit', type: 'Section', date: 'Nov 16', status: 'Present' },
      { id: 'att-uc2-3', sessionTitle: 'Lecture 4 — Water Cycle & Ecosystems', type: 'Lecture', date: 'Nov 09', status: 'Present' },
      { id: 'att-uc2-4', sessionTitle: 'Lecture 3 — Global Climate Policy', type: 'Lecture', date: 'Nov 02', status: 'Present' },
    ],
  },
};

