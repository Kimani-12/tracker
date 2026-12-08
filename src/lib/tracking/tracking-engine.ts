import { trackingDeadlines } from "@/config/tracking-deadlines";
import {
  academicUnits,
  students,
} from "@/data/demo-data";
import {
  longitudinalAssessmentRecords,
  studentNotifications,
  studentUnitRegistrations,
} from "@/data/student-journey";
import type {
  AssessmentStatus,
  EventProcessingLogEntry,
  LongitudinalAssessmentRecord,
  StudentNotification,
  TrackingEvent,
  TrackingState,
} from "@/types/academic";
import type { AcademicSystemConnector } from "@/lib/tracking/connector-contract";

const demoWorkflowId = "standard-assessment";

function addDays(date: string, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString();
}

function eventExists(
  state: TrackingState,
  assessmentId: string,
  type: TrackingEvent["type"],
) {
  return state.acceptedEvents.some(
    (event) => event.assessmentId === assessmentId && event.type === type,
  );
}

function validateEvent(
  state: TrackingState,
  event: TrackingEvent,
  connector: AcademicSystemConnector,
): string | null {
  if (event.sourceConnectorId !== connector.id) {
    return "Event source does not match the connector that submitted it.";
  }
  if (!connector.authorizedEventTypes.includes(event.type)) {
    return "Connector is not authorized to submit this event type.";
  }
  if (!students.some((student) => student.id === event.studentId)) {
    return "Unknown student record.";
  }
  if (!academicUnits.some((unit) => unit.id === event.unitId)) {
    return "Unknown academic unit.";
  }
  if (Number.isNaN(Date.parse(event.receivedAt))) {
    return "Event timestamp is invalid.";
  }

  const record = state.assessments.find(
    (assessment) => assessment.id === event.assessmentId,
  );
  const registration = state.registrations.find(
    (item) =>
      item.studentId === event.studentId &&
      item.unitId === event.unitId &&
      item.academicYear === event.academicYear,
  );

  if (event.type === "assessment.created") {
    if (record) return "Assessment identifier already exists.";
    if (!registration) return "Student has no simulated registration for this unit and year.";
    if (!event.payload.title.trim()) return "Assessment name is required.";
    if (Number.isNaN(Date.parse(event.payload.assessmentDate))) {
      return "Assessment date is invalid.";
    }
    return null;
  }

  if (!record) return "Unknown assessment record.";
  if (
    record.studentId !== event.studentId ||
    record.unitId !== event.unitId ||
    record.academicYear !== event.academicYear
  ) {
    return "Event details do not match the selected assessment record.";
  }
  if (record.origin !== "simulation") {
    return "Fixture records are read-only; generate a simulation assessment first.";
  }

  switch (event.type) {
    case "participation.confirmed":
      if (!eventExists(state, record.id, "assessment.created")) {
        return "Participation cannot be confirmed before the assessment is created.";
      }
      if (eventExists(state, record.id, "participation.confirmed")) {
        return "Student participation has already been confirmed.";
      }
      if (!event.payload.participationReference.trim()) {
        return "An authorized participation reference is required.";
      }
      return null;
    case "marks.submitted":
      if (!eventExists(state, record.id, "participation.confirmed")) {
        return "Marks cannot be submitted before participation is confirmed.";
      }
      if (eventExists(state, record.id, "marks.submitted")) {
        return "Marks have already been submitted for this assessment.";
      }
      return null;
    case "department.received":
      if (!eventExists(state, record.id, "marks.submitted")) {
        return "Department receipt cannot be confirmed before marks are submitted.";
      }
      if (eventExists(state, record.id, "department.received")) {
        return "Department receipt has already been confirmed.";
      }
      return null;
    case "marks.published":
      if (!connector.authorizedEventTypes.includes("marks.published")) {
        return "This connector is not authorized to publish marks.";
      }
      if (!eventExists(state, record.id, "department.received")) {
        return "Marks cannot be published before department receipt is confirmed.";
      }
      if (eventExists(state, record.id, "marks.published")) {
        return "Marks have already been published.";
      }
      if (!Number.isFinite(event.payload.mark) || event.payload.mark < 0 || event.payload.mark > 100) {
        return "Published demo mark must be between 0 and 100.";
      }
      return null;
    case "tracking.deadline-simulated":
      if (!Number.isInteger(event.payload.days) || event.payload.days < 1 || event.payload.days > 365) {
        return "Demo clock advance must be between 1 and 365 days.";
      }
      if (event.payload.scenario === "missing") {
        if (!eventExists(state, record.id, "participation.confirmed")) {
          return "Missing-mark detection requires confirmed student participation.";
        }
        if (eventExists(state, record.id, "marks.submitted")) {
          return "This record already has a marks submission; use the delay scenario.";
        }
      } else if (!eventExists(state, record.id, "marks.submitted")) {
        return "Processing delay requires a confirmed marks submission.";
      }
      return null;
    default: {
      const exhaustiveCheck: never = event;
      return `Unsupported event type: ${exhaustiveCheck}`;
    }
  }
}

function statusAfterEvent(
  record: LongitudinalAssessmentRecord,
  event: TrackingEvent,
): LongitudinalAssessmentRecord {
  switch (event.type) {
    case "assessment.created":
      return {
        ...record,
        lastUpdated: event.receivedAt,
        lastConfirmedAt: event.receivedAt,
        lastConfirmedStageId: "scheduled",
        outstandingStageId: "participation_confirmed",
      };
    case "participation.confirmed":
      return {
        ...record,
        status: "Pending",
        participationConfirmedAt: event.receivedAt,
        expectedBy: addDays(event.receivedAt, trackingDeadlines.marksSubmissionDays),
        lastUpdated: event.receivedAt,
        lastConfirmedAt: event.receivedAt,
        lastConfirmedStageId: "participation_confirmed",
        outstandingStageId: "marks_submitted",
      };
    case "marks.submitted":
      return {
        ...record,
        status: "Processing",
        marksSubmittedAt: event.receivedAt,
        expectedBy: addDays(event.receivedAt, trackingDeadlines.departmentReceiptDays),
        lastUpdated: event.receivedAt,
        lastConfirmedAt: event.receivedAt,
        lastConfirmedStageId: "marks_submitted",
        outstandingStageId: "department_received",
      };
    case "department.received":
      return {
        ...record,
        status: "Processing",
        departmentReceivedAt: event.receivedAt,
        expectedBy: addDays(event.receivedAt, trackingDeadlines.resultsPublicationDays),
        lastUpdated: event.receivedAt,
        lastConfirmedAt: event.receivedAt,
        lastConfirmedStageId: "department_received",
        outstandingStageId: "results_published",
      };
    case "marks.published":
      return {
        ...record,
        status: "Published",
        mark: event.payload.mark,
        expectedBy: undefined,
        lastUpdated: event.receivedAt,
        lastConfirmedAt: event.receivedAt,
        lastConfirmedStageId: "results_published",
        outstandingStageId: undefined,
      };
    case "tracking.deadline-simulated":
      return record;
    default: {
      const exhaustiveCheck: never = event;
      return exhaustiveCheck;
    }
  }
}

function makeNotification(
  event: TrackingEvent,
  record: LongitudinalAssessmentRecord,
): StudentNotification | null {
  const unit = academicUnits.find((item) => item.id === record.unitId);
  const student = students.find((item) => item.id === record.studentId);
  if (!unit || !student) return null;

  const detail = `${record.title} · ${unit.code} ${unit.name}`;
  const common = {
    id: `notification-${event.eventId}`,
    studentId: record.studentId,
    assessmentId: record.id,
    detail,
    createdAt: event.receivedAt.slice(0, 10),
  };

  switch (event.type) {
    case "assessment.created":
      return { ...common, type: "status-change", title: "Assessment record created" };
    case "participation.confirmed":
      return { ...common, type: "status-change", title: "Participation confirmed" };
    case "marks.submitted":
      return { ...common, type: "status-change", title: "Marks submission detected" };
    case "department.received":
      return { ...common, type: "status-change", title: "Department received marks" };
    case "marks.published":
      return { ...common, type: "published", title: "A mark was published" };
    case "tracking.deadline-simulated":
      return null;
    default: {
      const exhaustiveCheck: never = event;
      return exhaustiveCheck;
    }
  }
}

function makeLogEntry({
  state,
  event,
  sourceName,
  outcome,
  statusBefore,
  statusAfter,
  message,
}: {
  state: TrackingState;
  event: TrackingEvent;
  sourceName: string;
  outcome: EventProcessingLogEntry["outcome"];
  statusBefore: AssessmentStatus | null;
  statusAfter: AssessmentStatus | null;
  message: string;
}): EventProcessingLogEntry {
  return {
    attemptId: `attempt-${state.processingLog.length + 1}`,
    eventId: event.eventId,
    eventType: event.type,
    outcome,
    sourceName,
    receivedAt: event.receivedAt,
    studentId: event.studentId,
    academicYear: event.academicYear,
    unitId: event.unitId,
    assessmentId: event.assessmentId,
    statusBefore,
    statusAfter,
    message,
  };
}

export function detectOverdueAssessments(state: TrackingState): TrackingState {
  let assessments = state.assessments;
  let notifications = state.notifications;
  let processingLog = state.processingLog;

  for (const record of state.assessments) {
    if (
      record.origin !== "simulation" ||
      !record.participationConfirmedAt ||
      !record.expectedBy ||
      record.status === "Published" ||
      Date.parse(record.expectedBy) > Date.parse(state.demoClock)
    ) {
      continue;
    }

    const detectedStatus: AssessmentStatus = record.marksSubmittedAt
      ? "Delayed"
      : "Missing";
    if (record.status === detectedStatus) continue;

    const eventId = `detected-${record.id}-${detectedStatus.toLowerCase()}-${record.expectedBy}`;
    if (processingLog.some((entry) => entry.eventId === eventId)) continue;

    assessments = assessments.map((item) =>
      item.id === record.id
        ? { ...item, status: detectedStatus, lastUpdated: state.demoClock }
        : item,
    );

    const unit = academicUnits.find((item) => item.id === record.unitId);
    const detail = `${record.title} · ${unit?.code ?? "Unknown unit"} ${unit?.name ?? ""}`.trim();
    const notification: StudentNotification = {
      id: `notification-${eventId}`,
      studentId: record.studentId,
      assessmentId: record.id,
      type: detectedStatus === "Missing" ? "missing" : "delayed",
      title:
        detectedStatus === "Missing"
          ? "Missing mark identified"
          : "Assessment processing is delayed",
      detail,
      createdAt: state.demoClock.slice(0, 10),
    };
    if (!notifications.some((item) => item.id === notification.id)) {
      notifications = [...notifications, notification];
    }

    processingLog = [
      ...processingLog,
      {
        attemptId: `attempt-${processingLog.length + 1}`,
        eventId,
        eventType:
          detectedStatus === "Missing"
            ? "tracking.missing-detected"
            : "tracking.delay-detected",
        outcome: "processed",
        sourceName: "MarkTrial automatic tracking engine",
        receivedAt: state.demoClock,
        studentId: record.studentId,
        academicYear: record.academicYear,
        unitId: record.unitId,
        assessmentId: record.id,
        statusBefore: record.status,
        statusAfter: detectedStatus,
        message:
          detectedStatus === "Missing"
            ? "Confirmed participation passed the marks-submission deadline without a submission."
            : "A marks submission passed its expected processing deadline without publication.",
      },
    ];
  }

  return { ...state, assessments, notifications, processingLog };
}

export function processTrackingEvent(
  state: TrackingState,
  event: TrackingEvent,
  connector: AcademicSystemConnector,
): { state: TrackingState; result: EventProcessingLogEntry } {
  const existingRecord = state.assessments.find(
    (record) => record.id === event.assessmentId,
  );
  const statusBefore = existingRecord?.status ?? null;
  const alreadyReceived = state.processingLog.some(
    (entry) => entry.eventId === event.eventId,
  );

  if (alreadyReceived) {
    const result = makeLogEntry({
      state,
      event,
      sourceName: connector.displayName,
      outcome: "duplicate",
      statusBefore,
      statusAfter: statusBefore,
      message: "Duplicate event ID ignored; no record or notification was changed.",
    });
    const nextState = { ...state, processingLog: [...state.processingLog, result] };
    return { state: nextState, result };
  }

  const validationError = validateEvent(state, event, connector);
  if (validationError) {
    const result = makeLogEntry({
      state,
      event,
      sourceName: connector.displayName,
      outcome: "rejected",
      statusBefore,
      statusAfter: statusBefore,
      message: validationError,
    });
    const nextState = { ...state, processingLog: [...state.processingLog, result] };
    return { state: nextState, result };
  }

  let assessments = state.assessments;
  let registrations = state.registrations;

  if (event.type === "assessment.created") {
    const record: LongitudinalAssessmentRecord = {
      id: event.assessmentId,
      studentId: event.studentId,
      unitId: event.unitId,
      academicYear: event.academicYear,
      semester:
        state.registrations.find(
          (item) =>
            item.studentId === event.studentId &&
            item.unitId === event.unitId &&
            item.academicYear === event.academicYear,
        )?.semester ?? "Semester not specified",
      title: event.payload.title,
      kind: event.payload.kind,
      assessmentDate: event.payload.assessmentDate,
      status: "Pending",
      lastUpdated: event.receivedAt,
      lastConfirmedAt: event.receivedAt,
      lastConfirmedStageId: "scheduled",
      outstandingStageId: "participation_confirmed",
      workflowId: demoWorkflowId,
      origin: "simulation",
    };
    assessments = [...assessments, record];
    registrations = registrations.map((registration) =>
      registration.studentId === event.studentId &&
      registration.unitId === event.unitId &&
      registration.academicYear === event.academicYear
        ? { ...registration, expectedAssessments: registration.expectedAssessments + 1 }
        : registration,
    );
  } else {
    assessments = assessments.map((record) =>
      record.id === event.assessmentId ? statusAfterEvent(record, event) : record,
    );
  }

  const acceptedEvents = [...state.acceptedEvents, event];
  const clockAdvance =
    event.type === "tracking.deadline-simulated"
      ? addDays(state.demoClock, event.payload.days)
      : state.demoClock;
  const interimState: TrackingState = {
    ...state,
    demoClock: clockAdvance,
    assessments,
    registrations,
    acceptedEvents,
  };

  const affectedRecord = interimState.assessments.find(
    (record) => record.id === event.assessmentId,
  );
  if (!affectedRecord) {
    throw new Error(`Processed event ${event.eventId} did not resolve its assessment.`);
  }

  const notification = makeNotification(event, affectedRecord);
  const withNotification = notification
    ? { ...interimState, notifications: [...interimState.notifications, notification] }
    : interimState;
  const detectedState = detectOverdueAssessments(withNotification);
  const updatedRecord = detectedState.assessments.find(
    (record) => record.id === event.assessmentId,
  );
  const result = makeLogEntry({
    state: detectedState,
    event,
    sourceName: connector.displayName,
    outcome: "processed",
    statusBefore,
    statusAfter: updatedRecord?.status ?? null,
    message:
      event.type === "tracking.deadline-simulated"
        ? `Demo clock advanced ${event.payload.days} days; overdue assessment detection ran automatically.`
        : "Event validated and assessment tracking was updated.",
  });
  const nextState = {
    ...detectedState,
    processingLog: [...detectedState.processingLog, result],
  };
  return { state: nextState, result };
}

export function createInitialTrackingState(): TrackingState {
  return {
    version: 1,
    demoClock: "2026-06-15T12:00:00.000Z",
    assessments: longitudinalAssessmentRecordsWithFixtureOrigin(),
    registrations: studentUnitRegistrations.map((registration) => ({ ...registration })),
    acceptedEvents: [],
    processingLog: [],
    notifications: studentNotifications.map((notification) => ({ ...notification })),
    ledgerEntries: [],
    ledgerSubmissions: [],
  };
}

function longitudinalAssessmentRecordsWithFixtureOrigin() {
  return longitudinalAssessmentRecords.map((record) => ({
    ...record,
    origin: "fixture" as const,
  }));
}
