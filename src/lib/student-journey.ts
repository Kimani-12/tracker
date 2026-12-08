import {
  academicUnits,
  students,
} from "@/data/demo-data";
import {
  assessmentWorkflows,
  demoSnapshotDate,
} from "@/data/student-journey";
import { demoStudentId } from "@/data/student-journey";
import type {
  AcademicYear,
  AssessmentStatus,
  AssessmentTimelineStatus,
  AssessmentWorkflow,
  LongitudinalAssessmentRecord,
  Student,
  StudentUnitRegistration,
  TrackingState,
} from "@/types/academic";

export function getJourneyStudent(): Student | undefined {
  return students.find((student) => student.id === demoStudentId);
}

export function getStudentRecords(
  state: TrackingState,
): LongitudinalAssessmentRecord[] {
  return state.assessments.filter(
    (record) => record.studentId === demoStudentId,
  );
}

export function getYearRegistrations(
  year: AcademicYear,
  state: TrackingState,
): StudentUnitRegistration[] {
  return state.registrations.filter(
    (registration) =>
      registration.studentId === demoStudentId && registration.academicYear === year,
  );
}

export function getUnitRegistration(
  unitId: string,
  state: TrackingState,
): StudentUnitRegistration | undefined {
  return state.registrations.find(
    (registration) =>
      registration.studentId === demoStudentId && registration.unitId === unitId,
  );
}

export function getAssessmentRecord(
  assessmentId: string,
  state: TrackingState,
): LongitudinalAssessmentRecord | undefined {
  return getStudentRecords(state).find((record) => record.id === assessmentId);
}

export function getAssessmentWorkflow(
  record: LongitudinalAssessmentRecord,
): AssessmentWorkflow | undefined {
  return assessmentWorkflows.find((workflow) => workflow.id === record.workflowId);
}

export function getTimelineProgress(
  record: LongitudinalAssessmentRecord,
  workflow: AssessmentWorkflow,
): Array<{
  id: string;
  label: string;
  description: string;
  status: AssessmentTimelineStatus;
}> {
  const lastConfirmedIndex = workflow.stages.findIndex(
    (stage) => stage.id === record.lastConfirmedStageId,
  );

  if (lastConfirmedIndex === -1) {
    throw new Error(
      `Assessment ${record.id} references an unknown confirmed workflow stage.`,
    );
  }

  return workflow.stages.map((stage, index) => {
    let status: AssessmentTimelineStatus = "unconfirmed";
    if (index <= lastConfirmedIndex) {
      status = "confirmed";
    } else if (stage.id === record.outstandingStageId) {
      status = "outstanding";
    }

    return { ...stage, status };
  });
}

export function getLastConfirmedStageLabel(
  record: LongitudinalAssessmentRecord,
): string {
  const workflow = getAssessmentWorkflow(record);
  if (!workflow) {
    throw new Error(`Assessment ${record.id} references an unknown workflow.`);
  }

  const stage = workflow.stages.find(
    (item) => item.id === record.lastConfirmedStageId,
  );
  if (!stage) {
    throw new Error(
      `Assessment ${record.id} references an unknown confirmed workflow stage.`,
    );
  }

  return stage.label;
}

export function getUnitJourneySummary(
  unitId: string,
  state: TrackingState,
) {
  const registration = getUnitRegistration(unitId, state);
  if (!registration) return undefined;

  const unit = academicUnits.find((item) => item.id === unitId);
  if (!unit) return undefined;

  const records = getStudentRecords(state).filter(
    (record) => record.unitId === unitId,
  );
  const published = records.filter((record) => record.status === "Published").length;
  const pending = records.filter((record) => record.status === "Pending").length;
  const processing = records.filter(
    (record) => record.status === "Processing",
  ).length;
  const delayed = records.filter(
    (record) => record.status === "Delayed" || record.status === "Missing",
  ).length;

  return {
    registration,
    unit,
    records,
    published,
    pending,
    processing,
    delayed,
  };
}

export function getStatusCounts(
  records: LongitudinalAssessmentRecord[],
  registrations?: StudentUnitRegistration[],
) {
  return records.reduce(
    (counts, record) => {
      if (record.status === "Published") counts.published += 1;
      if (record.status === "Pending") counts.pending += 1;
      if (record.status === "Processing") counts.processing += 1;
      if (record.status === "Delayed" || record.status === "Missing") {
        counts.delayed += 1;
      }
      return counts;
    },
    {
      expected: records.length,
      published: 0,
      pending: 0,
      processing: 0,
      delayed: 0,
      registeredUnits: registrations?.length ?? 0,
    },
  );
}

export function isUnresolvedStatus(status: AssessmentStatus): boolean {
  return status === "Delayed" || status === "Missing";
}

export function formatOutstandingDuration(date: string, snapshot = demoSnapshotDate): string {
  const asDate = (value: string) =>
    new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  const start = asDate(date);
  const reference = asDate(snapshot);
  const monthDifference =
    (reference.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    reference.getUTCMonth() -
    start.getUTCMonth();
  const beforeAnniversary = reference.getUTCDate() < start.getUTCDate();
  const months = Math.max(1, monthDifference - (beforeAnniversary ? 1 : 0));
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years > 0) {
    const duration = `${years} year${years === 1 ? "" : "s"}`;
    return `About ${duration}${
      remainingMonths ? `, ${remainingMonths} month${remainingMonths === 1 ? "" : "s"}` : ""
    }`;
  }
  return `About ${months} month${months === 1 ? "" : "s"}`;
}
