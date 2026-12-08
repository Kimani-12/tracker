import assert from "node:assert/strict";
import { test } from "node:test";

import type { LedgerEntry, TrackingEvent } from "@/types/academic";
import {
  createInitialTrackingState,
  processTrackingEvent,
} from "@/lib/tracking/tracking-engine";
import { getInstitutionalAssessmentRows, getInstitutionalOverview } from "@/lib/institutional-monitoring";
import { getStudentRecords } from "@/lib/student-journey";
import { simulatedUniversityConnector } from "@/lib/tracking/simulated-university-connector";
import {
  createLedgerEvidence,
  LocalHashChainLedgerAdapter,
  verifyHashLinkedEntries,
} from "@/lib/verification/local-hash-chain-adapter";
import { enqueueLedgerSubmission } from "@/lib/verification/verification-service";

function makeEvent(
  eventId: string,
  assessmentId: string,
  receivedAt: string,
): TrackingEvent {
  return {
    eventId,
    type: "marks.submitted",
    sourceConnectorId: "simulated-university",
    receivedAt,
    studentId: "fictional-student-reference",
    academicYear: 2,
    unitId: "unit-demo",
    assessmentId,
    payload: { submissionReference: `source-${eventId}` },
  };
}

test("event evidence is reproducible and excludes student and mark details", () => {
  const event = makeEvent(
    "event-demo-1",
    "assessment-student-demo-1",
    "2026-12-07T12:00:00.000Z",
  );
  const first = createLedgerEvidence(event);
  const second = createLedgerEvidence(event);

  assert.deepEqual(first, second);
  assert.equal(first?.eventHash.length, 64);
  assert.equal(JSON.stringify(first).includes(event.studentId), false);
  assert.equal(
    Object.keys(first ?? {}).some((key) => key.toLowerCase().includes("mark")),
    false,
  );
  assert.equal(first?.assessmentReference.includes(event.assessmentId), false);
});

test("ledger appends are linked and retries return the existing entry", async () => {
  const adapter = new LocalHashChainLedgerAdapter();
  const firstEvent = makeEvent(
    "event-demo-1",
    "assessment-demo-1",
    "2026-12-07T12:00:00.000Z",
  );
  const secondEvent = makeEvent(
    "event-demo-2",
    "assessment-demo-2",
    "2026-12-07T12:01:00.000Z",
  );
  const acceptedEvents = [firstEvent, secondEvent];
  const firstEvidence = createLedgerEvidence(firstEvent);
  const secondEvidence = createLedgerEvidence(secondEvent);
  assert.ok(firstEvidence);
  assert.ok(secondEvidence);

  const firstEntry = await adapter.submit(firstEvidence, [], acceptedEvents);
  const secondEntry = await adapter.submit(
    secondEvidence,
    [firstEntry],
    acceptedEvents,
  );
  const retryEntry = await adapter.submit(
    firstEvidence,
    [firstEntry, secondEntry],
    acceptedEvents,
  );

  assert.equal(firstEntry.previousEntryHash, null);
  assert.equal(secondEntry.sequence, 2);
  assert.equal(secondEntry.previousEntryHash, firstEntry.entryHash);
  assert.equal(retryEntry.entryHash, firstEntry.entryHash);
  assert.deepEqual(
    verifyHashLinkedEntries([firstEntry, secondEntry], acceptedEvents).map(
      (check) => check.valid,
    ),
    [true, true],
  );
});

test("verification detects altered, missing, and reordered entries", async () => {
  const adapter = new LocalHashChainLedgerAdapter();
  const events = [
    makeEvent("event-demo-1", "assessment-demo-1", "2026-12-07T12:00:00.000Z"),
    makeEvent("event-demo-2", "assessment-demo-2", "2026-12-07T12:01:00.000Z"),
    makeEvent("event-demo-3", "assessment-demo-3", "2026-12-07T12:02:00.000Z"),
  ];
  const entries: LedgerEntry[] = [];
  for (const event of events) {
    const evidence = createLedgerEvidence(event);
    assert.ok(evidence);
    entries.push(await adapter.submit(evidence, entries, events));
  }

  const altered = entries.map((entry) => ({ ...entry }));
  altered[1] = {
    ...altered[1],
    eventTimestamp: `${altered[1].eventTimestamp}.tampered`,
  };
  assert.equal(
    verifyHashLinkedEntries(altered, events).some((check) => !check.valid),
    true,
  );

  assert.equal(
    verifyHashLinkedEntries([entries[0], entries[2]], events).some(
      (check) => !check.valid,
    ),
    true,
  );
  assert.equal(
    verifyHashLinkedEntries([...entries].reverse(), events).every(
      (check) => check.valid,
    ),
    false,
  );
});

test("unavailable ledger reports an error instead of fabricating a receipt", async () => {
  const adapter = new LocalHashChainLedgerAdapter();
  const event = makeEvent(
    "event-offline",
    "assessment-offline",
    "2026-12-07T12:00:00.000Z",
  );
  const evidence = createLedgerEvidence(event);
  assert.ok(evidence);
  const previousSetting = process.env.MARKTRIAL_DEMO_LEDGER_UNAVAILABLE;
  process.env.MARKTRIAL_DEMO_LEDGER_UNAVAILABLE = "1";
  try {
    await assert.rejects(
      adapter.submit(evidence, [], [event]),
      /temporarily unavailable/,
    );
  } finally {
    if (previousSetting === undefined) {
      delete process.env.MARKTRIAL_DEMO_LEDGER_UNAVAILABLE;
    } else {
      process.env.MARKTRIAL_DEMO_LEDGER_UNAVAILABLE = previousSetting;
    }
  }
});

test("only successfully processed accepted events are queued once", () => {
  const event = makeEvent(
    "event-queue-test",
    "assessment-queue-test",
    "2026-12-07T12:00:00.000Z",
  );
  const initialState = createInitialTrackingState();
  const acceptedState = {
    ...initialState,
    acceptedEvents: [event],
  };
  const queued = enqueueLedgerSubmission(acceptedState, event, "processed");
  const duplicateQueue = enqueueLedgerSubmission(queued, event, "processed");
  const rejected = enqueueLedgerSubmission(acceptedState, event, "rejected");
  const duplicateAttempt = enqueueLedgerSubmission(
    acceptedState,
    event,
    "duplicate",
  );

  assert.equal(queued.ledgerSubmissions.length, 1);
  assert.equal(duplicateQueue.ledgerSubmissions.length, 1);
  assert.equal(rejected.ledgerSubmissions.length, 0);
  assert.equal(duplicateAttempt.ledgerSubmissions.length, 0);
});

test("accepted processing produces evidence while rejected and duplicate attempts do not", async () => {
  const adapter = new LocalHashChainLedgerAdapter();
  const initialState = createInitialTrackingState();
  const event = simulatedUniversityConnector.createEvent(
    {
      type: "assessment.created",
      studentId: "NSU-240184",
      academicYear: 3,
      unitId: "unit-cs301",
      assessmentId: "sim-test-ledger-assessment",
      payload: {
        title: "Ledger pipeline test",
        kind: "CAT",
        assessmentDate: initialState.demoClock.slice(0, 10),
      },
    },
    initialState.demoClock,
  );
  const accepted = processTrackingEvent(
    initialState,
    event,
    simulatedUniversityConnector,
  );
  assert.equal(accepted.result.outcome, "processed");
  const queued = enqueueLedgerSubmission(
    accepted.state,
    event,
    accepted.result.outcome,
  );
  const evidence = createLedgerEvidence(event);
  assert.ok(evidence);
  const entry = await adapter.submit(
    evidence,
    queued.ledgerEntries,
    queued.acceptedEvents,
  );
  assert.equal(entry.eventReference, event.eventId);

  const rejectedEvent = simulatedUniversityConnector.createEvent(
    {
      type: "marks.submitted",
      studentId: "NSU-240184",
      academicYear: 3,
      unitId: "unit-cs301",
      assessmentId: "unknown-assessment",
      payload: { submissionReference: "test-submission" },
    },
    initialState.demoClock,
  );
  const rejected = processTrackingEvent(
    initialState,
    rejectedEvent,
    simulatedUniversityConnector,
  );
  const rejectedState = enqueueLedgerSubmission(
    rejected.state,
    rejectedEvent,
    rejected.result.outcome,
  );
  assert.equal(rejected.result.outcome, "rejected");
  assert.equal(rejectedState.ledgerSubmissions.length, 0);

  const duplicate = processTrackingEvent(
    accepted.state,
    event,
    simulatedUniversityConnector,
  );
  const duplicateState = enqueueLedgerSubmission(
    duplicate.state,
    event,
    duplicate.result.outcome,
  );
  assert.equal(duplicate.result.outcome, "duplicate");
  assert.equal(duplicateState.ledgerSubmissions.length, 0);
});

test("institution fixtures cover six fictional students without changing Avery's portal history", () => {
  const state = createInitialTrackingState();
  const rows = getInstitutionalAssessmentRows(state);
  const overview = getInstitutionalOverview(state);
  const unresolvedWithParticipation = state.assessments.filter(
    (record) =>
      (record.status === "Missing" || record.status === "Delayed") &&
      record.participationConfirmedAt &&
      record.expectedBy &&
      Date.parse(record.expectedBy) < Date.parse(state.demoClock),
  );
  const historicalUnresolved = rows.filter(
    ({ record, student }) =>
      record.academicYear < student.yearOfStudy &&
      (record.status === "Missing" || record.status === "Delayed"),
  );
  const pendingWithoutParticipation = rows.filter(
    ({ record, participationConfirmed }) =>
      record.status === "Pending" && !participationConfirmed,
  );

  assert.equal(overview.monitoredStudents, 6);
  assert.equal(overview.assessments, 44);
  assert.equal(
    overview.published,
    state.assessments.filter((record) => record.status === "Published").length,
  );
  assert.equal(
    overview.processing,
    state.assessments.filter((record) => record.status === "Processing").length,
  );
  assert.equal(
    overview.delayed,
    state.assessments.filter((record) => record.status === "Delayed").length,
  );
  assert.equal(
    overview.missing,
    state.assessments.filter((record) => record.status === "Missing").length,
  );
  assert.equal(new Set(rows.map((row) => row.department.id)).size, 3);
  assert.equal(
    new Set(state.assessments.map((record) => record.status)).size,
    5,
  );
  assert.equal(getStudentRecords(state).length, 24);
  assert.ok(unresolvedWithParticipation.length >= 1);
  assert.ok(historicalUnresolved.length >= 1);
  assert.ok(pendingWithoutParticipation.length >= 1);
  assert.ok(
    pendingWithoutParticipation.every((row) =>
      row.lastConfirmedStage.startsWith("Assessment scheduled"),
    ),
  );
  assert.ok(
    state.assessments
      .filter((record) => record.status === "Published")
      .every((record) => record.mark !== undefined),
  );
  assert.ok(
    state.registrations.every(
      (registration) =>
        state.assessments.filter(
          (record) =>
            record.studentId === registration.studentId &&
            record.unitId === registration.unitId &&
            record.academicYear === registration.academicYear,
        ).length === registration.expectedAssessments,
    ),
  );
});

test("prepared missing-mark lifecycle advances through real tracking stages", () => {
  const initialState = createInitialTrackingState();
  const assessmentId = "demo-scenario-avery-y3-cs301";
  let state = initialState;

  function processDraft(draft: Parameters<typeof simulatedUniversityConnector.createEvent>[0]) {
    const event = simulatedUniversityConnector.createEvent(draft, state.demoClock);
    const processed = processTrackingEvent(
      state,
      event,
      simulatedUniversityConnector,
    );
    state = processed.state;
    return processed.result;
  }

  const created = processDraft({
    type: "assessment.created",
    studentId: "NSU-240184",
    academicYear: 3,
    unitId: "unit-cs301",
    assessmentId,
    payload: {
      title: "Demonstration CAT",
      kind: "CAT",
      assessmentDate: state.demoClock.slice(0, 10),
    },
  });
  assert.equal(created.outcome, "processed");
  assert.equal(
    state.assessments.find((record) => record.id === assessmentId)?.status,
    "Pending",
  );

  processDraft({
    type: "participation.confirmed",
    studentId: "NSU-240184",
    academicYear: 3,
    unitId: "unit-cs301",
    assessmentId,
    payload: { participationReference: "DEMO-PARTICIPATION" },
  });
  assert.ok(
    state.assessments.find((record) => record.id === assessmentId)
      ?.participationConfirmedAt,
  );

  processDraft({
    type: "tracking.deadline-simulated",
    studentId: "NSU-240184",
    academicYear: 3,
    unitId: "unit-cs301",
    assessmentId,
    payload: { days: 30, scenario: "missing" },
  });
  assert.equal(
    state.assessments.find((record) => record.id === assessmentId)?.status,
    "Missing",
  );
  assert.ok(
    state.processingLog.some(
      (entry) =>
        entry.assessmentId === assessmentId &&
        entry.eventType === "tracking.missing-detected",
    ),
  );
  assert.ok(
    state.notifications.some(
      (notification) =>
        notification.assessmentId === assessmentId &&
        notification.type === "missing",
    ),
  );

  processDraft({
    type: "marks.submitted",
    studentId: "NSU-240184",
    academicYear: 3,
    unitId: "unit-cs301",
    assessmentId,
    payload: { submissionReference: "DEMO-SUBMISSION" },
  });
  processDraft({
    type: "department.received",
    studentId: "NSU-240184",
    academicYear: 3,
    unitId: "unit-cs301",
    assessmentId,
    payload: { receiptReference: "DEMO-RECEIPT" },
  });
  processDraft({
    type: "marks.published",
    studentId: "NSU-240184",
    academicYear: 3,
    unitId: "unit-cs301",
    assessmentId,
    payload: { mark: 78 },
  });
  const published = state.assessments.find((record) => record.id === assessmentId);
  assert.equal(published?.status, "Published");
  assert.equal(published?.mark, 78);
  assert.ok(
    state.notifications.some(
      (notification) =>
        notification.assessmentId === assessmentId &&
        notification.type === "published",
    ),
  );
});
