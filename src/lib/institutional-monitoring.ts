import { academicUnits, departments, students } from "@/data/demo-data";
import { getLastConfirmedStageLabel, isUnresolvedStatus } from "@/lib/student-journey";
import type {
  AcademicUnit,
  Department,
  EventProcessingLogEntry,
  LongitudinalAssessmentRecord,
  Student,
  StudentUnitRegistration,
  TrackingState,
} from "@/types/academic";

export interface InstitutionalAssessmentRow {
  record: LongitudinalAssessmentRecord;
  student: Student;
  unit: AcademicUnit;
  department: Department;
  registration: StudentUnitRegistration;
  lastConfirmedStage: string;
  participationConfirmed: boolean;
  latestLog?: EventProcessingLogEntry;
}

export function getInstitutionalAssessmentRows(
  state: TrackingState,
): InstitutionalAssessmentRow[] {
  return state.assessments.map((record) => {
    const student = students.find((item) => item.id === record.studentId);
    const unit = academicUnits.find((item) => item.id === record.unitId);
    const department = unit
      ? departments.find((item) => item.id === unit.departmentId)
      : undefined;
    const registration = state.registrations.find(
      (item) =>
        item.studentId === record.studentId &&
        item.unitId === record.unitId &&
        item.academicYear === record.academicYear,
    );

    if (!student || !unit || !department || !registration) {
      throw new Error(
        `Institutional monitoring data for assessment ${record.id} is incomplete.`,
      );
    }

    const participationConfirmed =
      Boolean(record.participationConfirmedAt) ||
      state.acceptedEvents.some(
        (event) =>
          event.assessmentId === record.id &&
          event.type === "participation.confirmed",
      );
    const latestLog = state.processingLog
      .filter((entry) => entry.assessmentId === record.id)
      .at(-1);

    return {
      record,
      student,
      unit,
      department,
      registration,
      lastConfirmedStage:
        record.origin === "fixture"
          ? `${getLastConfirmedStageLabel(record)} · fixture snapshot`
          : getLastConfirmedStageLabel(record),
      participationConfirmed,
      latestLog,
    };
  });
}

export function getInstitutionalOverview(state: TrackingState) {
  const monitoredStudentIds = new Set([
    ...state.registrations.map((registration) => registration.studentId),
    ...state.assessments.map((record) => record.studentId),
  ]);
  const historicalUnresolved = state.assessments.filter((record) => {
    if (!isUnresolvedStatus(record.status)) return false;
    const student = students.find((item) => item.id === record.studentId);
    if (!student) {
      throw new Error(`Unknown student ${record.studentId} in tracking state.`);
    }
    return record.academicYear < student.yearOfStudy;
  });

  return {
    monitoredStudents: monitoredStudentIds.size,
    assessments: state.assessments.length,
    published: state.assessments.filter((record) => record.status === "Published").length,
    processing: state.assessments.filter((record) => record.status === "Processing").length,
    delayed: state.assessments.filter((record) => record.status === "Delayed").length,
    missing: state.assessments.filter((record) => record.status === "Missing").length,
    historicalUnresolved: historicalUnresolved.length,
    awaitingSubmission: state.assessments.filter(
      (record) =>
        record.status !== "Published" &&
        record.outstandingStageId === "marks_submitted",
    ).length,
    awaitingDepartment: state.assessments.filter(
      (record) =>
        record.status !== "Published" &&
        record.outstandingStageId === "department_received",
    ).length,
    overdue: state.assessments.filter(
      (record) => {
        const expectedBy = record.expectedBy;
        return (
          record.status !== "Published" &&
          expectedBy !== undefined &&
          Date.parse(expectedBy) <= Date.parse(state.demoClock)
        );
      },
    ).length,
    participationWithoutPublication: state.assessments.filter(
      (record) =>
        record.status !== "Published" &&
        (Boolean(record.participationConfirmedAt) ||
          state.acceptedEvents.some(
            (event) =>
              event.assessmentId === record.id &&
              event.type === "participation.confirmed",
          )),
    ).length,
  };
}
