export type CourseSessionKind = 'Lecture' | 'Section';

export interface CourseSessionSlot {
  number: number; // 1..14
  kind: CourseSessionKind;
  title: string;
  weekLabel: string;
  defaultStatus: 'completed' | 'current' | 'upcoming';
}

export const CURRENT_SEMESTER_WEEK = 6;

const LECTURE_TOPICS_BY_COURSE: Record<string, string[]> = {
  CIT014: [
    'Introduction to C & Problem Solving',
    'Variables, Data Types & Operators',
    'Conditionals & Control Flow',
    'Loops & Nested Iteration',
    'Functions, Scope & Call Stack',
    '1D & 2D Arrays',
    'Midterm Revision & Problem Solving',
    'Pointers & Memory Addressing',
    'Pointer Arithmetic & Dynamic Allocation',
    'Strings & Character Manipulation',
    'Structures & Unions',
    'File I/O & Binary Streams',
    'Recursion & Modular Headers',
    'Final Course Review',
  ],
  MAT111: [
    'Functions, Domains & Graphs',
    'Limits & Limit Laws',
    'Continuity & Intermediate Value',
    'Derivatives & Differentiation Rules',
    'Chain Rule & Implicit Differentiation',
    'Related Rates & Linearization',
    'Midterm Revision & Applications',
    'Extrema & Mean Value Theorem',
    'Curve Sketching & Concavity',
    'Optimization Problems',
    'Antiderivatives & Indefinite Integrals',
    'Riemann Sums & Definite Integrals',
    'Fundamental Theorem of Calculus',
    'Final Course Review',
  ],
  PHY211: [
    'Electric Charge & Coulomb’s Law',
    'Electric Fields & Dipoles',
    'Electric Flux & Gauss’s Law',
    'Electric Potential & Energy',
    'Capacitance & Dielectrics',
    'Current, Resistance & Ohm’s Law',
    'Midterm Revision & Mechanics Recap',
    'DC Circuits & Kirchhoff’s Rules',
    'RC Circuits & Transients',
    'Magnetic Fields & Lorentz Force',
    'Biot-Savart & Ampère’s Law',
    'Faraday’s Law & Induction',
    'Inductance & AC Basics',
    'Final Course Review',
  ],
  UC1: [
    'Foundations of Critical Thinking',
    'Claims, Premises & Conclusions',
    'Deductive vs Inductive Arguments',
    'Logical Fallacies I',
    'Logical Fallacies II & Cognitive Biases',
    'Evaluating Evidence & Sources',
    'Midterm Case Workshop',
    'Argument Mapping & Reconstruction',
    'Media Literacy & Data Claims',
    'Scientific Reasoning & Hypotheses',
    'Ethical Frameworks & Dilemmas',
    'Persuasive & Technical Critique',
    'Group Presentations I',
    'Final Course Review',
  ],
  UC2: [
    'Earth’s Climate System & Atmosphere',
    'Greenhouse Effect & Energy Balance',
    'Carbon Cycle & Emissions Sources',
    'Climate History & Indicators',
    'Water Cycle & Ecosystem Impacts',
    'Urban Heat & Regional Vulnerability',
    'Midterm Policy Case Review',
    'Renewable Energy Transitions',
    'Carbon Footprint & Net-Zero Targets',
    'Sustainable Agriculture & Food Systems',
    'Circular Economy & Waste Reduction',
    'Global Treaties & Paris Agreement',
    'Campus Sustainability Projects',
    'Final Course Review',
  ],
};

const SECTION_TOPICS_BY_COURSE: Record<string, string[]> = {
  CIT014: [
    'IDE Setup & First C Program Lab',
    'Expressions, I/O & Tracing Sheet',
    'Branching & Switch Practice Lab',
    'Loop Patterns & Debugging Lab',
    'Functions & Stack Tracing Lab',
    'Arrays & Matrix Manipulation Lab',
    'Midterm Coding Drill Sheet',
    'Pointers & Memory Inspection Lab',
    'Dynamic Arrays (malloc/free) Lab',
    'String Processing Exercises Lab',
    'Student Records with Structs Lab',
    'File Read/Write Practical Lab',
    'Mini Project Integration Lab',
    'Practical Exam Revision Lab',
  ],
  MAT111: [
    'Domain, Range & Composition Sheet',
    'Algebraic & Trig Limits Sheet',
    'Continuity & Squeeze Theorem Sheet',
    'Differentiation Drills Sheet',
    'Chain & Implicit Rules Sheet',
    'Related Rates & Tangents Sheet',
    'Midterm Worked Problems Sheet',
    'Critical Points & MVT Sheet',
    'Curve Sketching Walkthrough Sheet',
    'Engineering Optimization Sheet',
    'Indefinite Integration Drills Sheet',
    'Riemann Sums & Area Sheet',
    'Definite Integrals & Substitution Sheet',
    'Final Exam Practice Sheet',
  ],
  PHY211: [
    'Lab Safety & Measurement Uncertainty',
    'Electrostatic Forces & Vectors Sheet',
    'Gauss’s Law & Field Mapping Lab',
    'Equipotential Surfaces Lab',
    'Capacitor Networks Lab',
    'Ohm’s Law & Multimeter Lab',
    'Midterm Problem-Solving Sheet',
    'Kirchhoff Multi-Loop Circuits Lab',
    'RC Oscilloscope Time Constant Lab',
    'Wheatstone Bridge Measurement Lab',
    'Magnetic Field of a Solenoid Lab',
    'Electromagnetic Induction Lab',
    'Lab Practical Evaluation',
    'Final Exam Formula Review',
  ],
  UC1: [
    'Argument Identification Activity',
    'Premise & Conclusion Workshop',
    'Validity & Soundness Drills',
    'Spotting Fallacies Case Study',
    'Bias Audit & News Analysis',
    'CRAAP Source Evaluation Workshop',
    'Midterm Debate Preparation',
    'Visual Argument Mapping Lab',
    'Statistical Claims Critique',
    'Research Article Review Workshop',
    'Ethics Case Debate Session',
    'Executive Summary Writing Lab',
    'Peer Critique Presentations',
    'Final Portfolio Review',
  ],
  UC2: [
    'Climate Data Reading Activity',
    'Energy Balance Modeling Sheet',
    'Carbon Footprint Audit Lab',
    'Emissions Comparison Workshop',
    'Water Conservation Case Lab',
    'Campus Heat-Island Survey',
    'Midterm Group Brief Workshop',
    'Solar & Wind Grid Simulation',
    'Net-Zero Action Plan Sheet',
    'Sustainable Campus Audit',
    'Circular Waste Redesign Activity',
    'Policy Brief Drafting Session',
    'Team Sustainability Presentations',
    'Final Project Showcase',
  ],
};

export function getCourseSessions(
  courseCode: string,
  kind: CourseSessionKind
): CourseSessionSlot[] {
  const source = kind === 'Lecture' ? LECTURE_TOPICS_BY_COURSE : SECTION_TOPICS_BY_COURSE;
  const fallback =
    kind === 'Lecture' ? LECTURE_TOPICS_BY_COURSE.CIT014 : SECTION_TOPICS_BY_COURSE.CIT014;
  const topics = source[courseCode] ?? fallback;

  return Array.from({ length: 14 }, (_, idx) => {
    const number = idx + 1;
    const defaultStatus: CourseSessionSlot['defaultStatus'] =
      number < CURRENT_SEMESTER_WEEK
        ? 'completed'
        : number === CURRENT_SEMESTER_WEEK
          ? 'current'
          : 'upcoming';

    return {
      number,
      kind,
      title: topics[idx] ?? `${kind} ${number}`,
      weekLabel: `Week ${number}`,
      defaultStatus,
    };
  });
}
