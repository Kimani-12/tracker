import type {
  AcademicUnit,
  Department,
  Institution,
  IntegrationSource,
  Lecturer,
  Student,
} from "@/types/academic";

export const institution: Institution = {
  id: "northstar-university",
  name: "Northstar University",
  shortName: "Northstar",
  academicYear: "2025 / 2026",
};

export const departments: Department[] = [
  {
    id: "computing",
    name: "Computing & Digital Systems",
    code: "CDS",
    studentCount: 684,
    lecturerCount: 24,
  },
  {
    id: "business",
    name: "Business & Economics",
    code: "BE",
    studentCount: 512,
    lecturerCount: 19,
  },
  {
    id: "health",
    name: "Health Sciences",
    code: "HS",
    studentCount: 438,
    lecturerCount: 27,
  },
];

export const students: Student[] = [
  {
    id: "NSU-240184",
    name: "Avery Morgan",
    departmentId: "computing",
    yearOfStudy: 3,
    admissionNumber: "NSU-2023-0418",
    programme: "BSc Software Engineering",
  },
  { id: "NSU-240219", name: "Jordan Lee", departmentId: "business", yearOfStudy: 2 },
  { id: "NSU-230076", name: "Samira Patel", departmentId: "health", yearOfStudy: 3 },
  { id: "NSU-250133", name: "Riley Chen", departmentId: "computing", yearOfStudy: 1 },
  { id: "NSU-230241", name: "Noah Williams", departmentId: "business", yearOfStudy: 3 },
  { id: "NSU-240308", name: "Maya Okafor", departmentId: "health", yearOfStudy: 2 },
];

export const lecturers: Lecturer[] = [
  { id: "lecturer-01", name: "Dr. Elena Brooks", departmentId: "computing", title: "Senior Lecturer" },
  { id: "lecturer-02", name: "Prof. Marcus Reid", departmentId: "business", title: "Associate Professor" },
  { id: "lecturer-03", name: "Dr. Aisha Ndlovu", departmentId: "health", title: "Lecturer" },
];

export const academicUnits: AcademicUnit[] = [
  { id: "unit-cs101", code: "CS 101", name: "Introduction to Programming", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-math103", code: "MATH 103", name: "Discrete Mathematics", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-cs204", code: "CS 204", name: "Data Structures", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-cs218", code: "CS 218", name: "Human-Computer Interaction", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-cs301", code: "CS 301", name: "Database Systems", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-cs314", code: "CS 314", name: "Software Engineering", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-cs401", code: "CS 401", name: "Cloud Computing", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-cs420", code: "CS 420", name: "Capstone Project", departmentId: "computing", lecturerId: "lecturer-01" },
  { id: "unit-be210", code: "BE 210", name: "Principles of Accounting", departmentId: "business", lecturerId: "lecturer-02" },
  { id: "unit-be225", code: "BE 225", name: "Microeconomics", departmentId: "business", lecturerId: "lecturer-02" },
  { id: "unit-hs301", code: "HS 301", name: "Community Health Practice", departmentId: "health", lecturerId: "lecturer-03" },
  { id: "unit-hs314", code: "HS 314", name: "Health Research Methods", departmentId: "health", lecturerId: "lecturer-03" },
];

export const integrationSources: IntegrationSource[] = [
  {
    id: "sis",
    name: "Student information system",
    category: "Student records",
    description: "A future connector could securely synchronize enrollment and unit registrations.",
  },
  {
    id: "lms",
    name: "Learning management system",
    category: "Assessments",
    description: "A future connector could monitor assessment schedules and published results.",
  },
  {
    id: "identity",
    name: "University identity provider",
    category: "Sign-in",
    description: "A future connector could support institution-managed access and roles.",
  },
];

export const studentRecordCount = students.length;
export const lecturerRecordCount = lecturers.length;
