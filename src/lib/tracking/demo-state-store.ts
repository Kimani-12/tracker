import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { createInitialTrackingState } from "@/lib/tracking/tracking-engine";
import type {
  LedgerEntry,
  LedgerSubmission,
  TrackingState,
} from "@/types/academic";

const stateDirectory = path.join(process.cwd(), ".marktrial-demo");
const statePath = path.join(stateDirectory, "tracking-state.json");
let mutationQueue: Promise<void> = Promise.resolve();

function isTrackingState(value: unknown): value is TrackingState {
  if (!value || typeof value !== "object") return false;
  const state = value as Record<string, unknown>;
  return (
    state.version === 1 &&
    typeof state.demoClock === "string" &&
    Array.isArray(state.assessments) &&
    Array.isArray(state.registrations) &&
    Array.isArray(state.acceptedEvents) &&
    Array.isArray(state.processingLog) &&
    Array.isArray(state.notifications)
  );
}

function isLedgerEntry(value: unknown): value is LedgerEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    Number.isInteger(entry.sequence) &&
    typeof entry.eventReference === "string" &&
    typeof entry.assessmentReference === "string" &&
    (entry.eventType === "assessment.created" ||
      entry.eventType === "participation.confirmed" ||
      entry.eventType === "marks.submitted" ||
      entry.eventType === "department.received" ||
      entry.eventType === "marks.published") &&
    typeof entry.eventTimestamp === "string" &&
    typeof entry.eventHash === "string" &&
    (typeof entry.previousEntryHash === "string" ||
      entry.previousEntryHash === null) &&
    typeof entry.entryHash === "string" &&
    typeof entry.transactionReference === "string"
  );
}

function isLedgerSubmission(value: unknown): value is LedgerSubmission {
  if (!value || typeof value !== "object") return false;
  const submission = value as Record<string, unknown>;
  return (
    typeof submission.eventReference === "string" &&
    (submission.status === "pending" ||
      submission.status === "recorded" ||
      submission.status === "failed") &&
    Number.isInteger(submission.attempts) &&
    Number(submission.attempts) >= 0 &&
    (submission.lastAttemptAt === undefined ||
      typeof submission.lastAttemptAt === "string") &&
    (submission.error === undefined || typeof submission.error === "string") &&
    (submission.transactionReference === undefined ||
      typeof submission.transactionReference === "string")
  );
}

const ledgerEventTypes = new Set([
  "assessment.created",
  "participation.confirmed",
  "marks.submitted",
  "department.received",
  "marks.published",
]);

function migrateLedgerState(state: TrackingState) {
  const ledgerEntries = state.ledgerEntries ?? [];
  const ledgerSubmissions = [...(state.ledgerSubmissions ?? [])];
  const submissionReferences = new Set(
    ledgerSubmissions.map((submission) => submission.eventReference),
  );
  const entryReferences = new Set(
    ledgerEntries.map((entry) => entry.eventReference),
  );

  for (const event of state.acceptedEvents) {
    if (
      ledgerEventTypes.has(event.type) &&
      !submissionReferences.has(event.eventId) &&
      !entryReferences.has(event.eventId)
    ) {
      ledgerSubmissions.push({
        eventReference: event.eventId,
        status: "pending",
        attempts: 0,
      });
      submissionReferences.add(event.eventId);
    }
  }

  return {
    state: { ...state, ledgerEntries, ledgerSubmissions },
    changed:
      !Array.isArray(state.ledgerEntries) ||
      !Array.isArray(state.ledgerSubmissions) ||
      ledgerSubmissions.length !== (state.ledgerSubmissions?.length ?? 0),
  };
}

function needsFixtureDatasetMigration(state: TrackingState) {
  return (
    state.assessments.length === 24 &&
    state.assessments.every((record) => record.origin === "fixture") &&
    state.acceptedEvents.length === 0 &&
    state.processingLog.length === 0 &&
    state.ledgerEntries.length === 0 &&
    state.ledgerSubmissions.length === 0
  );
}

async function writeState(state: TrackingState) {
  await mkdir(stateDirectory, { recursive: true });
  const temporaryPath = path.join(stateDirectory, `tracking-state-${randomUUID()}.tmp`);
  await writeFile(temporaryPath, JSON.stringify(state, null, 2), "utf8");
  await rename(temporaryPath, statePath);
}

export async function readTrackingState(): Promise<TrackingState> {
  try {
    const storedFile = await readFile(statePath, "utf8");
    const parsed: unknown = JSON.parse(storedFile);
    if (!isTrackingState(parsed)) {
      throw new Error(
        "Saved MarkTrial demo state has an unsupported format. Reset the demo state to continue.",
      );
    }
    const stored = parsed as TrackingState & {
      ledgerEntries?: unknown;
      ledgerSubmissions?: unknown;
    };
    if (
      (stored.ledgerEntries !== undefined &&
        (!Array.isArray(stored.ledgerEntries) ||
          !stored.ledgerEntries.every(isLedgerEntry))) ||
      (stored.ledgerSubmissions !== undefined &&
        (!Array.isArray(stored.ledgerSubmissions) ||
          !stored.ledgerSubmissions.every(isLedgerSubmission)))
    ) {
      throw new Error(
        "Saved MarkTrial ledger state has an unsupported format. Reset the demo state to continue.",
      );
    }

    const migrated = migrateLedgerState(parsed);
    const state = needsFixtureDatasetMigration(migrated.state)
      ? createInitialTrackingState()
      : migrated.state;
    if (migrated.changed || state !== migrated.state) await writeState(state);
    return state;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      const initialState = createInitialTrackingState();
      await writeState(initialState);
      return initialState;
    }
    throw error;
  }
}

export async function updateTrackingState<T>(
  update: (state: TrackingState) => { state: TrackingState; result: T },
): Promise<T> {
  const operation = mutationQueue.then(async () => {
    const currentState = await readTrackingState();
    const { state, result } = update(currentState);
    await writeState(state);
    return result;
  });
  mutationQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export async function resetTrackingState(): Promise<TrackingState> {
  const operation = mutationQueue.then(async () => {
    const state = createInitialTrackingState();
    await writeState(state);
    return state;
  });
  mutationQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}
