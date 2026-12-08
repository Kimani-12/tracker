import type {
  AssessmentStatus,
  AssessmentWorkflow,
  LongitudinalAssessmentRecord,
  StudentNotification,
  StudentUnitRegistration,
} from "@/types/academic";

export const demoStudentId = "NSU-240184";
const workflowId = "standard-assessment";

export const demoSnapshotDate = "2026-06-15";

export const studentUnitRegistrations: StudentUnitRegistration[] = [
  { id: "reg-y1-cs101", studentId: demoStudentId, unitId: "unit-cs101", academicYear: 1, academicYearLabel: "2023 / 2024", semester: "Semester 1", expectedAssessments: 3 },
  { id: "reg-y1-math103", studentId: demoStudentId, unitId: "unit-math103", academicYear: 1, academicYearLabel: "2023 / 2024", semester: "Semester 2", expectedAssessments: 3 },
  { id: "reg-y2-cs204", studentId: demoStudentId, unitId: "unit-cs204", academicYear: 2, academicYearLabel: "2024 / 2025", semester: "Semester 1", expectedAssessments: 3 },
  { id: "reg-y2-cs218", studentId: demoStudentId, unitId: "unit-cs218", academicYear: 2, academicYearLabel: "2024 / 2025", semester: "Semester 2", expectedAssessments: 3 },
  { id: "reg-y3-cs301", studentId: demoStudentId, unitId: "unit-cs301", academicYear: 3, academicYearLabel: "2025 / 2026", semester: "Semester 1", expectedAssessments: 3 },
  { id: "reg-y3-cs314", studentId: demoStudentId, unitId: "unit-cs314", academicYear: 3, academicYearLabel: "2025 / 2026", semester: "Semester 2", expectedAssessments: 3 },
  { id: "reg-y4-cs401", studentId: demoStudentId, unitId: "unit-cs401", academicYear: 4, academicYearLabel: "2026 / 2027", semester: "Semester 1", expectedAssessments: 3 },
  { id: "reg-y4-cs420", studentId: demoStudentId, unitId: "unit-cs420", academicYear: 4, academicYearLabel: "2026 / 2027", semester: "Semester 2", expectedAssessments: 3 },
  { id: "reg-jordan-y2-be210", studentId: "NSU-240219", unitId: "unit-be210", academicYear: 2, academicYearLabel: "2024 / 2025", semester: "Semester 1", expectedAssessments: 2 },
  { id: "reg-jordan-y2-be225", studentId: "NSU-240219", unitId: "unit-be225", academicYear: 2, academicYearLabel: "2024 / 2025", semester: "Semester 2", expectedAssessments: 2 },
  { id: "reg-samira-y3-hs301", studentId: "NSU-230076", unitId: "unit-hs301", academicYear: 3, academicYearLabel: "2025 / 2026", semester: "Semester 1", expectedAssessments: 2 },
  { id: "reg-samira-y3-hs314", studentId: "NSU-230076", unitId: "unit-hs314", academicYear: 3, academicYearLabel: "2025 / 2026", semester: "Semester 2", expectedAssessments: 2 },
  { id: "reg-riley-y1-cs101", studentId: "NSU-250133", unitId: "unit-cs101", academicYear: 1, academicYearLabel: "2023 / 2024", semester: "Semester 1", expectedAssessments: 2 },
  { id: "reg-riley-y1-math103", studentId: "NSU-250133", unitId: "unit-math103", academicYear: 1, academicYearLabel: "2023 / 2024", semester: "Semester 2", expectedAssessments: 2 },
  { id: "reg-noah-y3-be210", studentId: "NSU-230241", unitId: "unit-be210", academicYear: 3, academicYearLabel: "2025 / 2026", semester: "Semester 1", expectedAssessments: 2 },
  { id: "reg-noah-y3-be225", studentId: "NSU-230241", unitId: "unit-be225", academicYear: 3, academicYearLabel: "2025 / 2026", semester: "Semester 2", expectedAssessments: 2 },
  { id: "reg-maya-y2-hs301", studentId: "NSU-240308", unitId: "unit-hs301", academicYear: 2, academicYearLabel: "2024 / 2025", semester: "Semester 1", expectedAssessments: 2 },
  { id: "reg-maya-y2-hs314", studentId: "NSU-240308", unitId: "unit-hs314", academicYear: 2, academicYearLabel: "2024 / 2025", semester: "Semester 2", expectedAssessments: 2 },
];

export const assessmentWorkflows: AssessmentWorkflow[] = [
  {
    id: workflowId,
    name: "Standard assessment tracking",
    stages: [
      { id: "scheduled", label: "Assessment scheduled", description: "An assessment date is present in the simulated record." },
      { id: "participation_confirmed", label: "Participation confirmed", description: "The simulated source confirms student participation." },
      { id: "marks_submitted", label: "Marks submitted", description: "A marks submission is confirmed by the simulated source." },
      { id: "department_received", label: "Marks received by department", description: "The simulated source confirms the department received the submission." },
      { id: "results_published", label: "Results published", description: "An officially released mark is available in the simulated source." },
    ],
  },
];

const statusProgress: Record<
  AssessmentStatus,
  { lastConfirmedStageId: string; outstandingStageId?: string }
> = {
  Published: { lastConfirmedStageId: "results_published" },
  Processing: { lastConfirmedStageId: "department_received", outstandingStageId: "results_published" },
  Pending: { lastConfirmedStageId: "scheduled", outstandingStageId: "participation_confirmed" },
  Delayed: { lastConfirmedStageId: "marks_submitted", outstandingStageId: "department_received" },
  Missing: { lastConfirmedStageId: "participation_confirmed", outstandingStageId: "marks_submitted" },
};

function record(
  id: string,
  unitId: string,
  academicYear: 1 | 2 | 3 | 4,
  semester: string,
  title: string,
  kind: "CAT" | "Examination" | "Continuous assessment",
  assessmentDate: string,
  status: AssessmentStatus,
  lastUpdated: string,
  mark?: number,
): LongitudinalAssessmentRecord {
  const progress = statusProgress[status];
  return {
    id,
    studentId: demoStudentId,
    unitId,
    academicYear,
    semester,
    title,
    kind,
    assessmentDate,
    status,
    ...(status === "Published" && mark !== undefined ? { mark } : {}),
    lastUpdated,
    lastConfirmedAt: lastUpdated,
    lastConfirmedStageId: progress.lastConfirmedStageId,
    ...(progress.outstandingStageId ? { outstandingStageId: progress.outstandingStageId } : {}),
    workflowId,
  };
}

function studentRecord(
  studentId: string,
  ...recordArguments: Parameters<typeof record>
): LongitudinalAssessmentRecord {
  return { ...record(...recordArguments), studentId };
}

function withFixtureProcessing(
  assessment: LongitudinalAssessmentRecord,
  dates: {
    participationConfirmedAt: string;
    marksSubmittedAt?: string;
    expectedBy: string;
    lastUpdated: string;
  },
): LongitudinalAssessmentRecord {
  return {
    ...assessment,
    participationConfirmedAt: dates.participationConfirmedAt,
    ...(dates.marksSubmittedAt
      ? { marksSubmittedAt: dates.marksSubmittedAt }
      : {}),
    expectedBy: dates.expectedBy,
    lastConfirmedAt: dates.marksSubmittedAt ?? dates.participationConfirmedAt,
    lastUpdated: dates.lastUpdated,
  };
}

export const longitudinalAssessmentRecords: LongitudinalAssessmentRecord[] = [
  record("journey-y1-cs101-cat1", "unit-cs101", 1, "Semester 1", "CAT 1", "CAT", "2023-10-12", "Published", "2023-11-02", 84),
  withFixtureProcessing(
    record("journey-y1-cs101-cat2", "unit-cs101", 1, "Semester 1", "CAT 2", "CAT", "2023-11-17", "Missing", "2023-12-02"),
    {
      participationConfirmedAt: "2023-11-17T09:00:00.000Z",
      expectedBy: "2023-12-01T09:00:00.000Z",
      lastUpdated: "2023-12-02T09:00:00.000Z",
    },
  ),
  record("journey-y1-cs101-exam", "unit-cs101", 1, "Semester 1", "Final examination", "Examination", "2023-12-08", "Published", "2024-01-12", 79),

  record("journey-y1-math103-cat1", "unit-math103", 1, "Semester 2", "CAT 1", "CAT", "2024-03-14", "Published", "2024-03-28", 77),
  record("journey-y1-math103-cat2", "unit-math103", 1, "Semester 2", "CAT 2", "CAT", "2024-04-25", "Published", "2024-05-07", 81),
  record("journey-y1-math103-exam", "unit-math103", 1, "Semester 2", "Final examination", "Examination", "2024-06-11", "Published", "2024-07-02", 74),

  record("journey-y2-cs204-cat1", "unit-cs204", 2, "Semester 1", "CAT 1", "CAT", "2024-10-10", "Published", "2024-10-25", 82),
  withFixtureProcessing(
    record("journey-y2-cs204-cat2", "unit-cs204", 2, "Semester 1", "CAT 2", "CAT", "2024-11-21", "Delayed", "2024-12-16"),
    {
      participationConfirmedAt: "2024-11-21T09:00:00.000Z",
      marksSubmittedAt: "2024-12-01T09:00:00.000Z",
      expectedBy: "2024-12-08T09:00:00.000Z",
      lastUpdated: "2024-12-16T09:00:00.000Z",
    },
  ),
  record("journey-y2-cs204-exam", "unit-cs204", 2, "Semester 1", "Final examination", "Examination", "2024-12-12", "Published", "2025-01-20", 76),

  record("journey-y2-cs218-cat1", "unit-cs218", 2, "Semester 2", "CAT 1", "CAT", "2025-03-07", "Published", "2025-03-21", 88),
  record("journey-y2-cs218-cat2", "unit-cs218", 2, "Semester 2", "CAT 2", "CAT", "2025-04-18", "Published", "2025-05-03", 80),
  record("journey-y2-cs218-exam", "unit-cs218", 2, "Semester 2", "Final examination", "Examination", "2025-06-09", "Published", "2025-06-28", 83),

  record("journey-y3-cs301-cat1", "unit-cs301", 3, "Semester 1", "CAT 1", "CAT", "2025-10-16", "Published", "2025-10-30", 86),
  record("journey-y3-cs301-cat2", "unit-cs301", 3, "Semester 1", "CAT 2", "CAT", "2025-11-20", "Processing", "2025-11-27"),
  record("journey-y3-cs301-exam", "unit-cs301", 3, "Semester 1", "Final examination", "Examination", "2025-12-11", "Pending", "2025-12-11"),

  record("journey-y3-cs314-cat1", "unit-cs314", 3, "Semester 2", "CAT 1", "CAT", "2026-03-12", "Published", "2026-03-26", 90),
  record("journey-y3-cs314-cat2", "unit-cs314", 3, "Semester 2", "CAT 2", "CAT", "2026-04-23", "Pending", "2026-04-23"),
  record("journey-y3-cs314-exam", "unit-cs314", 3, "Semester 2", "Final examination", "Examination", "2026-06-10", "Pending", "2026-06-10"),

  record("journey-y4-cs401-cat1", "unit-cs401", 4, "Semester 1", "CAT 1", "CAT", "2026-10-15", "Pending", "2026-10-15"),
  record("journey-y4-cs401-cat2", "unit-cs401", 4, "Semester 1", "CAT 2", "CAT", "2026-11-19", "Pending", "2026-11-19"),
  record("journey-y4-cs401-exam", "unit-cs401", 4, "Semester 1", "Final examination", "Examination", "2026-12-10", "Pending", "2026-12-10"),

  record("journey-y4-cs420-cat1", "unit-cs420", 4, "Semester 2", "Project checkpoint 1", "Continuous assessment", "2027-03-11", "Pending", "2027-03-11"),
  record("journey-y4-cs420-cat2", "unit-cs420", 4, "Semester 2", "Project checkpoint 2", "Continuous assessment", "2027-04-22", "Pending", "2027-04-22"),
  record("journey-y4-cs420-exam", "unit-cs420", 4, "Semester 2", "Final examination", "Examination", "2027-06-10", "Pending", "2027-06-10"),

  studentRecord("NSU-240219", "journey-jordan-y2-be210-cat1", "unit-be210", 2, "Semester 1", "CAT 1", "CAT", "2024-10-10", "Published", "2024-10-25", 78),
  studentRecord("NSU-240219", "journey-jordan-y2-be210-exam", "unit-be210", 2, "Semester 1", "Final examination", "Examination", "2024-12-12", "Pending", "2024-12-12"),
  withFixtureProcessing(
    studentRecord("NSU-240219", "journey-jordan-y2-be225-cat1", "unit-be225", 2, "Semester 2", "CAT 1", "CAT", "2025-03-07", "Delayed", "2025-04-04"),
    {
      participationConfirmedAt: "2025-03-07T09:00:00.000Z",
      marksSubmittedAt: "2025-03-14T09:00:00.000Z",
      expectedBy: "2025-03-21T09:00:00.000Z",
      lastUpdated: "2025-04-04T09:00:00.000Z",
    },
  ),
  studentRecord("NSU-240219", "journey-jordan-y2-be225-exam", "unit-be225", 2, "Semester 2", "Final examination", "Examination", "2025-06-09", "Pending", "2025-06-09"),

  studentRecord("NSU-230076", "journey-samira-y3-hs301-practical", "unit-hs301", 3, "Semester 1", "Practical assessment", "Continuous assessment", "2025-10-17", "Published", "2025-11-02", 90),
  studentRecord("NSU-230076", "journey-samira-y3-hs301-exam", "unit-hs301", 3, "Semester 1", "Final examination", "Examination", "2025-12-10", "Processing", "2025-12-18"),
  studentRecord("NSU-230076", "journey-samira-y3-hs314-cat1", "unit-hs314", 3, "Semester 2", "CAT 1", "CAT", "2026-03-12", "Pending", "2026-03-12"),
  studentRecord("NSU-230076", "journey-samira-y3-hs314-exam", "unit-hs314", 3, "Semester 2", "Final examination", "Examination", "2026-06-10", "Pending", "2026-06-10"),

  studentRecord("NSU-250133", "journey-riley-y1-cs101-cat1", "unit-cs101", 1, "Semester 1", "CAT 1", "CAT", "2023-10-12", "Published", "2023-10-27", 86),
  studentRecord("NSU-250133", "journey-riley-y1-cs101-cat2", "unit-cs101", 1, "Semester 1", "CAT 2", "CAT", "2023-11-17", "Pending", "2023-11-17"),
  studentRecord("NSU-250133", "journey-riley-y1-math103-cat1", "unit-math103", 1, "Semester 2", "CAT 1", "CAT", "2024-03-14", "Published", "2024-03-28", 73),
  studentRecord("NSU-250133", "journey-riley-y1-math103-exam", "unit-math103", 1, "Semester 2", "Final examination", "Examination", "2024-06-11", "Pending", "2024-06-11"),

  studentRecord("NSU-230241", "journey-noah-y3-be210-cat1", "unit-be210", 3, "Semester 1", "CAT 1", "CAT", "2025-10-16", "Published", "2025-10-30", 76),
  studentRecord("NSU-230241", "journey-noah-y3-be210-exam", "unit-be210", 3, "Semester 1", "Final examination", "Examination", "2025-12-11", "Processing", "2025-12-18"),
  withFixtureProcessing(
    studentRecord("NSU-230241", "journey-noah-y3-be225-cat1", "unit-be225", 3, "Semester 2", "CAT 1", "CAT", "2026-04-18", "Missing", "2026-05-04"),
    {
      participationConfirmedAt: "2026-04-18T09:00:00.000Z",
      expectedBy: "2026-05-02T09:00:00.000Z",
      lastUpdated: "2026-05-04T09:00:00.000Z",
    },
  ),
  studentRecord("NSU-230241", "journey-noah-y3-be225-exam", "unit-be225", 3, "Semester 2", "Final examination", "Examination", "2026-06-09", "Pending", "2026-06-09"),

  studentRecord("NSU-240308", "journey-maya-y2-hs301-practical", "unit-hs301", 2, "Semester 1", "Practical assessment", "Continuous assessment", "2024-10-17", "Published", "2024-11-01", 87),
  studentRecord("NSU-240308", "journey-maya-y2-hs301-exam", "unit-hs301", 2, "Semester 1", "Final examination", "Examination", "2024-12-10", "Pending", "2024-12-10"),
  withFixtureProcessing(
    studentRecord("NSU-240308", "journey-maya-y2-hs314-cat1", "unit-hs314", 2, "Semester 2", "CAT 1", "CAT", "2025-03-07", "Delayed", "2025-04-01"),
    {
      participationConfirmedAt: "2025-03-07T09:00:00.000Z",
      marksSubmittedAt: "2025-03-14T09:00:00.000Z",
      expectedBy: "2025-03-21T09:00:00.000Z",
      lastUpdated: "2025-04-01T09:00:00.000Z",
    },
  ),
  studentRecord("NSU-240308", "journey-maya-y2-hs314-exam", "unit-hs314", 2, "Semester 2", "Final examination", "Examination", "2025-06-11", "Pending", "2025-06-11"),
];

export const studentNotifications: StudentNotification[] = [
  {
    id: "notice-01",
    studentId: demoStudentId,
    assessmentId: "journey-y3-cs301-cat1",
    type: "published",
    title: "A mark was published",
    detail: "CAT 1 · CS 301 Database Systems",
    createdAt: "2025-10-30",
  },
  {
    id: "notice-02",
    studentId: demoStudentId,
    assessmentId: "journey-y2-cs204-cat2",
    type: "delayed",
    title: "A result is taking longer than expected",
    detail: "CAT 2 · CS 204 Data Structures",
    createdAt: "2024-12-16",
  },
  {
    id: "notice-03",
    studentId: demoStudentId,
    assessmentId: "journey-y1-cs101-cat2",
    type: "missing",
    title: "Historical mark still unconfirmed",
    detail: "CAT 2 · CS 101 Introduction to Programming",
    createdAt: "2023-11-20",
  },
  {
    id: "notice-04",
    studentId: demoStudentId,
    assessmentId: "journey-y3-cs301-cat2",
    type: "status-change",
    title: "Tracking status updated",
    detail: "CAT 2 · CS 301 Database Systems is processing",
    createdAt: "2025-11-27",
  },
  {
    id: "notice-05",
    studentId: "NSU-240219",
    assessmentId: "journey-jordan-y2-be225-cat1",
    type: "delayed",
    title: "A result is taking longer than expected",
    detail: "CAT 1 · BE 225 Microeconomics",
    createdAt: "2025-04-04",
  },
  {
    id: "notice-06",
    studentId: "NSU-230241",
    assessmentId: "journey-noah-y3-be225-cat1",
    type: "missing",
    title: "Missing mark identified",
    detail: "CAT 1 · BE 225 Microeconomics",
    createdAt: "2026-05-04",
  },
  {
    id: "notice-07",
    studentId: "NSU-240308",
    assessmentId: "journey-maya-y2-hs314-cat1",
    type: "delayed",
    title: "A result is taking longer than expected",
    detail: "CAT 1 · HS 314 Health Research Methods",
    createdAt: "2025-04-01",
  },
];
