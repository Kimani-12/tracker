import type {
  LedgerEntry,
  LedgerEventType,
  LedgerSubmissionStatus,
  LedgerVerificationStatus,
  TrackingEvent,
} from "@/types/academic";

export interface LedgerEvidence {
  eventReference: string;
  assessmentReference: string;
  eventType: LedgerEventType;
  eventTimestamp: string;
  eventHash: string;
}

export interface LedgerAdapterStatus {
  adapterName: string;
  mode: "local-demonstration" | "hyperledger-fabric";
  available: boolean;
  description: string;
}

export interface LedgerEntryCheck {
  eventReference: string;
  sequence: number;
  valid: boolean;
  message: string;
}

export interface LedgerAdapter {
  getStatus(): LedgerAdapterStatus;
  verify(
    entries: readonly LedgerEntry[],
    acceptedEvents: readonly TrackingEvent[],
  ): Promise<LedgerEntryCheck[]>;
  submit(
    evidence: LedgerEvidence,
    currentEntries: readonly LedgerEntry[],
    acceptedEvents: readonly TrackingEvent[],
  ): Promise<LedgerEntry>;
}

export interface LedgerVerificationRow {
  eventReference: string;
  assessmentId: string;
  assessmentReference: string;
  eventType: LedgerEventType;
  eventTimestamp: string;
  eventHash?: string;
  previousEntryHash?: string | null;
  entryHash?: string;
  transactionReference?: string;
  submissionStatus?: LedgerSubmissionStatus;
  processingStatus: "Processed" | "Unmatched";
  status: LedgerVerificationStatus;
  message: string;
}

export interface LedgerVerificationReport {
  adapter: LedgerAdapterStatus;
  totalEntries: number;
  verifiedEntries: number;
  pendingEntries: number;
  failedEntries: number;
  latestRecordedEvent?: LedgerVerificationRow;
  rows: LedgerVerificationRow[];
}
