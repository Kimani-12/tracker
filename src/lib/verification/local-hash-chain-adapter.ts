import { createHash } from "node:crypto";

import type {
  LedgerEntry,
  LedgerEventType,
  TrackingEvent,
} from "@/types/academic";
import type {
  LedgerAdapter,
  LedgerAdapterStatus,
  LedgerEvidence,
} from "@/lib/verification/ledger-contract";

const ledgerEventTypes = new Set<LedgerEventType>([
  "assessment.created",
  "participation.confirmed",
  "marks.submitted",
  "department.received",
  "marks.published",
]);

export class LedgerUnavailableError extends Error {
  constructor() {
    super("The local demonstration ledger is temporarily unavailable.");
    this.name = "LedgerUnavailableError";
  }
}

export class LedgerIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LedgerIntegrityError";
  }
}

export function isLedgerEventType(value: string): value is LedgerEventType {
  return ledgerEventTypes.has(value as LedgerEventType);
}

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function canonicalEvidence(evidence: Omit<LedgerEvidence, "eventHash">) {
  return JSON.stringify({
    schemaVersion: 1,
    eventReference: evidence.eventReference,
    assessmentReference: evidence.assessmentReference,
    eventType: evidence.eventType,
    eventTimestamp: evidence.eventTimestamp,
  });
}

export function createLedgerEvidence(event: TrackingEvent): LedgerEvidence | null {
  if (!isLedgerEventType(event.type)) return null;

  const evidence = {
    eventReference: event.eventId,
    assessmentReference: `assessment-${sha256(event.assessmentId).slice(0, 24)}`,
    eventType: event.type,
    eventTimestamp: event.receivedAt,
  };
  return { ...evidence, eventHash: sha256(canonicalEvidence(evidence)) };
}

function canonicalLedgerEntry(entry: Omit<LedgerEntry, "entryHash">) {
  return JSON.stringify({
    schemaVersion: 1,
    sequence: entry.sequence,
    eventReference: entry.eventReference,
    assessmentReference: entry.assessmentReference,
    eventType: entry.eventType,
    eventTimestamp: entry.eventTimestamp,
    eventHash: entry.eventHash,
    previousEntryHash: entry.previousEntryHash,
    transactionReference: entry.transactionReference,
  });
}

function calculateEntryHash(entry: Omit<LedgerEntry, "entryHash">) {
  return sha256(canonicalLedgerEntry(entry));
}

export function verifyHashLinkedEntries(
  entries: readonly LedgerEntry[],
  acceptedEvents: readonly TrackingEvent[],
) {
  const eventCounts = new Map<string, number>();
  for (const entry of entries) {
    eventCounts.set(
      entry.eventReference,
      (eventCounts.get(entry.eventReference) ?? 0) + 1,
    );
  }

  let expectedPreviousHash: string | null = null;
  return entries.map((entry, index) => {
    const issues: string[] = [];
    if (entry.sequence !== index + 1) {
      issues.push("Ledger entries are missing or out of sequence.");
    }
    if (entry.previousEntryHash !== expectedPreviousHash) {
      issues.push("The previous-entry hash does not match the preceding record.");
    }
    if ((eventCounts.get(entry.eventReference) ?? 0) > 1) {
      issues.push("The event reference appears more than once in the ledger.");
    }

    const event = acceptedEvents.find(
      (candidate) => candidate.eventId === entry.eventReference,
    );
    const evidence = event ? createLedgerEvidence(event) : null;
    if (!evidence) {
      issues.push("No accepted tracking event matches this ledger entry.");
    } else if (
      evidence.assessmentReference !== entry.assessmentReference ||
      evidence.eventType !== entry.eventType ||
      evidence.eventTimestamp !== entry.eventTimestamp ||
      evidence.eventHash !== entry.eventHash
    ) {
      issues.push("The ledger evidence does not match the accepted event metadata.");
    }

    const { entryHash, ...payload } = entry;
    if (calculateEntryHash(payload) !== entryHash) {
      issues.push("The current-entry hash does not match the stored ledger record.");
    }

    expectedPreviousHash = entry.entryHash;
    return {
      eventReference: entry.eventReference,
      sequence: entry.sequence,
      valid: issues.length === 0,
      message: issues.join(" "),
    };
  });
}

export class LocalHashChainLedgerAdapter implements LedgerAdapter {
  getStatus(): LedgerAdapterStatus {
    const available = process.env.MARKTRIAL_DEMO_LEDGER_UNAVAILABLE !== "1";
    return {
      adapterName: "Local hash-linked demonstration ledger",
      mode: "local-demonstration",
      available,
      description: available
        ? "A single-instance local SHA-256 hash chain; not a distributed blockchain."
        : "The local demonstration ledger is configured as unavailable.",
    };
  }

  async verify(
    entries: readonly LedgerEntry[],
    acceptedEvents: readonly TrackingEvent[],
  ) {
    return verifyHashLinkedEntries(entries, acceptedEvents);
  }

  async submit(
    evidence: LedgerEvidence,
    currentEntries: readonly LedgerEntry[],
    acceptedEvents: readonly TrackingEvent[],
  ): Promise<LedgerEntry> {
    if (!this.getStatus().available) throw new LedgerUnavailableError();

    const checks = verifyHashLinkedEntries(currentEntries, acceptedEvents);
    if (checks.some((check) => !check.valid)) {
      throw new LedgerIntegrityError(
        "The existing demonstration ledger is inconsistent; no new entry was added.",
      );
    }

    const existing = currentEntries.find(
      (entry) => entry.eventReference === evidence.eventReference,
    );
    if (existing) {
      if (
        existing.assessmentReference !== evidence.assessmentReference ||
        existing.eventType !== evidence.eventType ||
        existing.eventTimestamp !== evidence.eventTimestamp ||
        existing.eventHash !== evidence.eventHash
      ) {
        throw new LedgerIntegrityError(
          "An event reference already exists with different ledger evidence.",
        );
      }
      return existing;
    }

    const unsignedEntry: Omit<LedgerEntry, "entryHash"> = {
      sequence: currentEntries.length + 1,
      eventReference: evidence.eventReference,
      assessmentReference: evidence.assessmentReference,
      eventType: evidence.eventType,
      eventTimestamp: evidence.eventTimestamp,
      eventHash: evidence.eventHash,
      previousEntryHash: currentEntries.at(-1)?.entryHash ?? null,
      transactionReference: `demo-tx-${sha256(evidence.eventReference).slice(0, 24)}`,
    };
    return {
      ...unsignedEntry,
      entryHash: calculateEntryHash(unsignedEntry),
    };
  }
}

export const localHashChainLedger = new LocalHashChainLedgerAdapter();
