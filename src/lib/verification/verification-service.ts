import type {
  EventProcessingLogEntry,
  LedgerEntry,
  LedgerSubmission,
  LedgerVerificationStatus,
  TrackingEvent,
  TrackingState,
} from "@/types/academic";
import type {
  LedgerAdapter,
  LedgerAdapterStatus,
  LedgerVerificationReport,
  LedgerVerificationRow,
} from "@/lib/verification/ledger-contract";
import {
  createLedgerEvidence,
  isLedgerEventType,
  LedgerIntegrityError,
  LedgerUnavailableError,
  localHashChainLedger,
} from "@/lib/verification/local-hash-chain-adapter";
import {
  readTrackingState,
  updateTrackingState,
} from "@/lib/tracking/demo-state-store";

const adapter: LedgerAdapter = localHashChainLedger;

export function enqueueLedgerSubmission(
  state: TrackingState,
  event: TrackingEvent,
  processingOutcome: EventProcessingLogEntry["outcome"],
): TrackingState {
  if (
    processingOutcome !== "processed" ||
    !isLedgerEventType(event.type) ||
    !state.acceptedEvents.some((item) => item.eventId === event.eventId)
  ) {
    return state;
  }
  if (
    state.ledgerEntries.some((entry) => entry.eventReference === event.eventId) ||
    state.ledgerSubmissions.some(
      (submission) => submission.eventReference === event.eventId,
    )
  ) {
    return state;
  }

  const submission: LedgerSubmission = {
    eventReference: event.eventId,
    status: "pending",
    attempts: 0,
  };
  return {
    ...state,
    ledgerSubmissions: [...state.ledgerSubmissions, submission],
  };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The ledger adapter returned an unknown error.";
}

async function submitOne(eventReference: string) {
  const preparation = await updateTrackingState((state) => {
    const submission = state.ledgerSubmissions.find(
      (item) => item.eventReference === eventReference,
    );
    if (!submission || submission.status === "recorded") {
      return { state, result: null };
    }

    const event = state.acceptedEvents.find(
      (item) => item.eventId === eventReference,
    );
    const evidence = event ? createLedgerEvidence(event) : null;
    if (!event || !evidence) {
      const failedSubmission: LedgerSubmission = {
        ...submission,
        status: "failed",
        error: "No eligible accepted tracking event is available for this submission.",
      };
      return {
        state: {
          ...state,
          ledgerSubmissions: state.ledgerSubmissions.map((item) =>
            item.eventReference === eventReference ? failedSubmission : item,
          ),
        },
        result: null,
      };
    }

    const attemptAt = new Date().toISOString();
    const pendingSubmission: LedgerSubmission = {
      ...submission,
      status: "pending",
      attempts: submission.attempts + 1,
      lastAttemptAt: attemptAt,
      error: undefined,
    };
    return {
      state: {
        ...state,
        ledgerSubmissions: state.ledgerSubmissions.map((item) =>
          item.eventReference === eventReference ? pendingSubmission : item,
        ),
      },
      result: { evidence },
    };
  });

  if (!preparation?.evidence) return;

  const stateBeforeSubmission = await readTrackingState();
  const event = stateBeforeSubmission.acceptedEvents.find(
    (item) => item.eventId === eventReference,
  );
  const evidence = event ? createLedgerEvidence(event) : null;
  if (!event || !evidence) return;

  let ledgerEntry: LedgerEntry;
  try {
    ledgerEntry = await adapter.submit(
      evidence,
      stateBeforeSubmission.ledgerEntries,
      stateBeforeSubmission.acceptedEvents,
    );
    const proposedEntries = stateBeforeSubmission.ledgerEntries.some(
      (entry) => entry.eventReference === eventReference,
    )
      ? stateBeforeSubmission.ledgerEntries
      : [...stateBeforeSubmission.ledgerEntries, ledgerEntry];
    const check = (await adapter.verify(
      proposedEntries,
      stateBeforeSubmission.acceptedEvents,
    )).find((item) => item.eventReference === eventReference);
    if (!check?.valid) {
      throw new LedgerIntegrityError(
        check?.message ||
          "The submitted ledger entry could not be verified against the accepted event.",
      );
    }
  } catch (error) {
    if (
      !(error instanceof LedgerUnavailableError) &&
      !(error instanceof LedgerIntegrityError)
    ) {
      console.error("MarkTrial ledger submission failed.", error);
    }
    const status = error instanceof LedgerUnavailableError ? "pending" : "failed";
    await updateTrackingState((state) => ({
      state: {
        ...state,
        ledgerSubmissions: state.ledgerSubmissions.map((submission) =>
          submission.eventReference === eventReference
            ? {
                ...submission,
                status,
                error: getErrorMessage(error),
              }
            : submission,
        ),
      },
      result: undefined,
    }));
    return;
  }

  await updateTrackingState((state) => {
    const existing = state.ledgerEntries.find(
      (entry) => entry.eventReference === eventReference,
    );
    if (existing && existing.entryHash !== ledgerEntry.entryHash) {
      const error = "An existing ledger entry conflicts with the retry result.";
      return {
        state: {
          ...state,
          ledgerSubmissions: state.ledgerSubmissions.map((submission) =>
            submission.eventReference === eventReference
              ? { ...submission, status: "failed", error }
              : submission,
          ),
        },
        result: undefined,
      };
    }

    const ledgerSnapshotUnchanged =
      state.ledgerEntries.length ===
        stateBeforeSubmission.ledgerEntries.length &&
      state.ledgerEntries.at(-1)?.entryHash ===
        stateBeforeSubmission.ledgerEntries.at(-1)?.entryHash;
    if (!ledgerSnapshotUnchanged) {
      const error = "The ledger changed while this submission was in progress.";
      return {
        state: {
          ...state,
          ledgerSubmissions: state.ledgerSubmissions.map((submission) =>
            submission.eventReference === eventReference
              ? { ...submission, status: "failed", error }
              : submission,
          ),
        },
        result: undefined,
      };
    }

    const entries = existing
      ? state.ledgerEntries
      : [...state.ledgerEntries, ledgerEntry];
    return {
      state: {
        ...state,
        ledgerEntries: entries,
        ledgerSubmissions: state.ledgerSubmissions.map((submission) =>
          submission.eventReference === eventReference
            ? {
                ...submission,
                status: "recorded",
                transactionReference: ledgerEntry.transactionReference,
                error: undefined,
              }
            : submission,
        ),
      },
      result: undefined,
    };
  });
}

let submissionQueue: Promise<void> = Promise.resolve();

export function dispatchLedgerSubmissions(eventReference?: string) {
  const operation = submissionQueue.then(async () => {
    const state = await readTrackingState();
    const candidates = state.ledgerSubmissions
      .filter(
        (submission) =>
          (submission.status === "pending" || submission.status === "failed") &&
          (!eventReference || submission.eventReference === eventReference),
      )
      .map((submission) => submission.eventReference);

    for (const reference of candidates) {
      await submitOne(reference);
    }
  });
  submissionQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

function createUnmatchedRow(entry: LedgerEntry): LedgerVerificationRow {
  return {
    eventReference: entry.eventReference,
    assessmentId: "",
    assessmentReference: entry.assessmentReference,
    eventType: entry.eventType,
    eventTimestamp: entry.eventTimestamp,
    eventHash: entry.eventHash,
    previousEntryHash: entry.previousEntryHash,
    entryHash: entry.entryHash,
    transactionReference: entry.transactionReference,
    processingStatus: "Unmatched",
    status: "Integrity mismatch",
    message: "No accepted MarkTrial event matches this ledger record.",
  };
}

export async function buildLedgerVerificationReport(
  state: TrackingState,
  adapterStatus: LedgerAdapterStatus = adapter.getStatus(),
): Promise<LedgerVerificationReport> {
  const entryChecks = await adapter.verify(
    state.ledgerEntries,
    state.acceptedEvents,
  );
  const submissions = new Map(
    state.ledgerSubmissions.map((submission) => [
      submission.eventReference,
      submission,
    ]),
  );
  const entries = new Map<string, LedgerEntry>();
  const duplicateReferences = new Set<string>();
  for (const entry of state.ledgerEntries) {
    if (entries.has(entry.eventReference)) {
      duplicateReferences.add(entry.eventReference);
    } else {
      entries.set(entry.eventReference, entry);
    }
  }

  const acceptedRows: LedgerVerificationRow[] = state.acceptedEvents.flatMap(
    (event) => {
      const evidence = createLedgerEvidence(event);
      if (!evidence) return [];

      const entry = entries.get(event.eventId);
      const submission = submissions.get(event.eventId);
      const entryIndex = entry
        ? state.ledgerEntries.indexOf(entry)
        : -1;
      const check = entryIndex >= 0 ? entryChecks[entryIndex] : undefined;
      let status: LedgerVerificationStatus;
      let message: string;

      if (duplicateReferences.has(event.eventId)) {
        status = "Integrity mismatch";
        message = "The event reference appears more than once in the ledger.";
      } else if (entry && !check?.valid) {
        status = "Integrity mismatch";
        message =
          check?.message || "The stored ledger entry could not be verified.";
      } else if (entry) {
        status = "Verified";
        message =
          "The event metadata and hash links match the accepted MarkTrial event.";
      } else if (submission?.status === "recorded") {
        status = "Integrity mismatch";
        message = "The submission is marked recorded, but its ledger entry is missing.";
      } else if (submission?.status === "failed") {
        status = "Verification failed";
        message = submission.error || "The ledger submission failed.";
      } else if (!adapterStatus.available) {
        status = "Ledger unavailable";
        message =
          submission?.error || "The local demonstration ledger is unavailable.";
      } else {
        status = "Pending verification";
        message =
          submission?.error || "The accepted event has not yet been recorded.";
      }

      return [
        {
          eventReference: event.eventId,
          assessmentId: event.assessmentId,
          assessmentReference: evidence.assessmentReference,
          eventType: evidence.eventType,
          eventTimestamp: event.receivedAt,
          eventHash: entry?.eventHash,
          previousEntryHash: entry?.previousEntryHash,
          entryHash: entry?.entryHash,
          transactionReference: entry?.transactionReference,
          submissionStatus: submission?.status,
          processingStatus: "Processed",
          status,
          message,
        },
      ];
    },
  );

  const acceptedReferences = new Set(
    state.acceptedEvents.map((event) => event.eventId),
  );
  const unmatchedRows = state.ledgerEntries
    .filter((entry) => !acceptedReferences.has(entry.eventReference))
    .map(createUnmatchedRow);
  const rows = [...acceptedRows, ...unmatchedRows].sort((a, b) => {
    const entryA = entries.get(a.eventReference);
    const entryB = entries.get(b.eventReference);
    if (entryA && entryB) return entryB.sequence - entryA.sequence;
    if (entryA) return -1;
    if (entryB) return 1;
    return Date.parse(b.eventTimestamp) - Date.parse(a.eventTimestamp);
  });

  const verifiedEntries = rows.filter(
    (row) => row.entryHash && row.status === "Verified",
  ).length;
  const pendingEntries = rows.filter(
    (row) =>
      row.status === "Pending verification" ||
      row.status === "Ledger unavailable",
  ).length;
  const failedEntries = rows.filter(
    (row) =>
      row.status === "Verification failed" ||
      row.status === "Integrity mismatch",
  ).length;
  const latestEntry = state.ledgerEntries.at(-1);
  const latestRecordedEvent = latestEntry
    ? rows.find((row) => row.eventReference === latestEntry.eventReference)
    : undefined;

  return {
    adapter: adapterStatus,
    totalEntries: state.ledgerEntries.length,
    verifiedEntries,
    pendingEntries,
    failedEntries,
    latestRecordedEvent,
    rows,
  };
}

export function getAssessmentLedgerRows(
  report: LedgerVerificationReport,
  assessmentId: string,
) {
  return report.rows.filter((row) => row.assessmentId === assessmentId);
}
