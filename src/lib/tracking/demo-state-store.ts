import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

import { createInitialTrackingState } from "@/lib/tracking/tracking-engine";
import type {
  LedgerEntry,
  LedgerSubmission,
  TrackingState,
} from "@/types/academic";

const stateRowId = 1;
const maxWriteAttempts = 12;
let mutationQueue: Promise<void> = Promise.resolve();
let databaseClient: NeonQueryFunction<false, false> | undefined;

type VersionedState = {
  state: TrackingState;
  version: number;
  changed: boolean;
};

function getDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is required. Configure a Neon Postgres connection string before using MarkTrial.",
    );
  }

  if (!databaseClient) databaseClient = neon(connectionString);
  return databaseClient;
}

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

function normalizeState(value: unknown) {
  const parsed =
    typeof value === "string" ? (JSON.parse(value) as unknown) : value;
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

  return {
    state,
    changed: migrated.changed || state !== migrated.state,
  };
}

async function readStoredState(): Promise<VersionedState | null> {
  const rows = await getDatabase()`
    SELECT state, version
    FROM marktrial_demo_state
    WHERE id = ${stateRowId}
  `;
  const row: unknown = rows[0];
  if (row === undefined) return null;
  if (
    !row ||
    typeof row !== "object" ||
    !("state" in row) ||
    !("version" in row)
  ) {
    throw new Error("Neon returned an invalid MarkTrial state row.");
  }

  const version =
    typeof row.version === "number" ? row.version : Number(row.version);
  if (!Number.isSafeInteger(version) || version < 1) {
    throw new Error("Saved MarkTrial database version is invalid.");
  }

  return { ...normalizeState(row.state), version };
}

async function insertInitialState() {
  const initialState = createInitialTrackingState();
  await getDatabase()`
    INSERT INTO marktrial_demo_state (id, state, version)
    VALUES (${stateRowId}, ${JSON.stringify(initialState)}::jsonb, 1)
    ON CONFLICT (id) DO NOTHING
  `;
}

async function saveState(
  state: TrackingState,
  expectedVersion: number,
): Promise<boolean> {
  const rows = await getDatabase()`
    UPDATE marktrial_demo_state
    SET state = ${JSON.stringify(state)}::jsonb,
        version = version + 1,
        updated_at = now()
    WHERE id = ${stateRowId} AND version = ${expectedVersion}
    RETURNING version
  `;
  return rows.length > 0;
}

async function readVersionedState(): Promise<VersionedState> {
  for (let attempt = 0; attempt < maxWriteAttempts; attempt += 1) {
    const stored = await readStoredState();
    if (!stored) {
      await insertInitialState();
      continue;
    }

    if (!stored.changed) return stored;
    if (await saveState(stored.state, stored.version)) {
      return {
        state: stored.state,
        version: stored.version + 1,
        changed: false,
      };
    }
  }

  throw new Error(
    "MarkTrial state changed too frequently to load safely. Please retry the request.",
  );
}

export async function readTrackingState(): Promise<TrackingState> {
  const { state } = await readVersionedState();
  return state;
}

export async function updateTrackingState<T>(
  update: (state: TrackingState) => { state: TrackingState; result: T },
): Promise<T> {
  const operation = mutationQueue.then(async () => {
    for (let attempt = 0; attempt < maxWriteAttempts; attempt += 1) {
      const current = await readVersionedState();
      const { state, result } = update(current.state);
      if (await saveState(state, current.version)) return result;
    }

    throw new Error(
      "MarkTrial state changed too frequently to update safely. Please retry the request.",
    );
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
    for (let attempt = 0; attempt < maxWriteAttempts; attempt += 1) {
      const current = await readVersionedState();
      if (await saveState(state, current.version)) return state;
    }

    throw new Error(
      "MarkTrial state changed too frequently to reset safely. Please retry the request.",
    );
  });
  mutationQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}
