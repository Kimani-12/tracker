export type AssessmentKind = "CAT" | "Examination" | "Continuous assessment";
export type AssessmentStatus =
  | "Published"
  | "Processing"
  | "Pending"
  | "Delayed"
  | "Missing";
export type AcademicYear = 1 | 2 | 3 | 4;
export type AssessmentTimelineStatus = "confirmed" | "outstanding" | "unconfirmed";

export interface Institution {
  id: string;
  name: string;
  shortName: string;
  academicYear: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  studentCount: number;
  lecturerCount: number;
}

export interface Student {
  id: string;
  name: string;
  departmentId: string;
  yearOfStudy: number;
  admissionNumber?: string;
  programme?: string;
}

export interface Lecturer {
  id: string;
  name: string;
  departmentId: string;
  title: string;
}

export interface AcademicUnit {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  lecturerId: string;
}

export interface AssessmentRecord {
  id: string;
  studentId: string;
  unitId: string;
  kind: AssessmentKind;
  title: string;
  dueDate: string;
  status: AssessmentStatus;
  mark?: number;
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: "blue" | "teal" | "amber" | "red";
}

export interface DepartmentSnapshot {
  departmentId: string;
  records: number;
  published: number;
  pending: number;
  missing: number;
}

export interface IntegrationSource {
  id: string;
  name: string;
  category: string;
  description: string;
}

export interface StudentUnitRegistration {
  id: string;
  studentId: string;
  unitId: string;
  academicYear: AcademicYear;
  academicYearLabel: string;
  semester: string;
  expectedAssessments: number;
}

export interface LongitudinalAssessmentRecord {
  id: string;
  studentId: string;
  unitId: string;
  academicYear: AcademicYear;
  semester: string;
  title: string;
  kind: AssessmentKind;
  assessmentDate?: string;
  status: AssessmentStatus;
  mark?: number;
  lastUpdated: string;
  lastConfirmedAt: string;
  lastConfirmedStageId: string;
  outstandingStageId?: string;
  workflowId: string;
  origin?: "fixture" | "simulation";
  participationConfirmedAt?: string;
  marksSubmittedAt?: string;
  departmentReceivedAt?: string;
  expectedBy?: string;
}

export interface AssessmentWorkflowStage {
  id: string;
  label: string;
  description: string;
}

export interface AssessmentWorkflow {
  id: string;
  name: string;
  stages: AssessmentWorkflowStage[];
}

export interface StudentNotification {
  id: string;
  studentId: string;
  assessmentId: string;
  type: "published" | "delayed" | "missing" | "status-change";
  title: string;
  detail: string;
  createdAt: string;
}

export interface DemoMissingMarkReport {
  reference: string;
  assessmentId: string;
  createdAt: string;
}

export interface TrackingEventContext {
  studentId: string;
  academicYear: AcademicYear;
  unitId: string;
  assessmentId: string;
}

export type TrackingEventType =
  | "assessment.created"
  | "participation.confirmed"
  | "marks.submitted"
  | "department.received"
  | "marks.published"
  | "tracking.deadline-simulated";

interface TrackingEventBase extends TrackingEventContext {
  eventId: string;
  sourceConnectorId: string;
  receivedAt: string;
}

export type TrackingEvent =
  | (TrackingEventBase & {
      type: "assessment.created";
      payload: {
        title: string;
        kind: AssessmentKind;
        assessmentDate: string;
      };
    })
  | (TrackingEventBase & {
      type: "participation.confirmed";
      payload: { participationReference: string };
    })
  | (TrackingEventBase & {
      type: "marks.submitted";
      payload: { submissionReference: string };
    })
  | (TrackingEventBase & {
      type: "department.received";
      payload: { receiptReference: string };
    })
  | (TrackingEventBase & {
      type: "marks.published";
      payload: { mark: number };
    })
  | (TrackingEventBase & {
      type: "tracking.deadline-simulated";
      payload: { days: number; scenario: "missing" | "delay" };
    });

export type TrackingEventDraft =
  | (TrackingEventContext & {
      type: "assessment.created";
      payload: {
        title: string;
        kind: AssessmentKind;
        assessmentDate: string;
      };
    })
  | (TrackingEventContext & {
      type: "participation.confirmed";
      payload: { participationReference: string };
    })
  | (TrackingEventContext & {
      type: "marks.submitted";
      payload: { submissionReference: string };
    })
  | (TrackingEventContext & {
      type: "department.received";
      payload: { receiptReference: string };
    })
  | (TrackingEventContext & {
      type: "marks.published";
      payload: { mark: number };
    })
  | (TrackingEventContext & {
      type: "tracking.deadline-simulated";
      payload: { days: number; scenario: "missing" | "delay" };
    });

export interface EventProcessingLogEntry {
  attemptId: string;
  eventId: string;
  eventType: TrackingEventType | "tracking.missing-detected" | "tracking.delay-detected";
  outcome: "processed" | "rejected" | "duplicate" | "failed";
  sourceName: string;
  receivedAt: string;
  studentId: string;
  academicYear: AcademicYear;
  unitId: string;
  assessmentId: string;
  statusBefore: AssessmentStatus | null;
  statusAfter: AssessmentStatus | null;
  message: string;
}

export type LedgerEventType =
  | "assessment.created"
  | "participation.confirmed"
  | "marks.submitted"
  | "department.received"
  | "marks.published";

export type LedgerSubmissionStatus = "pending" | "recorded" | "failed";

export type LedgerVerificationStatus =
  | "Verified"
  | "Pending verification"
  | "Verification failed"
  | "Integrity mismatch"
  | "Ledger unavailable";

export interface LedgerEntry {
  sequence: number;
  eventReference: string;
  assessmentReference: string;
  eventType: LedgerEventType;
  eventTimestamp: string;
  eventHash: string;
  previousEntryHash: string | null;
  entryHash: string;
  transactionReference: string;
}

export interface LedgerSubmission {
  eventReference: string;
  status: LedgerSubmissionStatus;
  attempts: number;
  lastAttemptAt?: string;
  error?: string;
  transactionReference?: string;
}

export interface TrackingState {
  version: 1;
  demoClock: string;
  assessments: LongitudinalAssessmentRecord[];
  registrations: StudentUnitRegistration[];
  acceptedEvents: TrackingEvent[];
  processingLog: EventProcessingLogEntry[];
  notifications: StudentNotification[];
  ledgerEntries: LedgerEntry[];
  ledgerSubmissions: LedgerSubmission[];
}
