import { NextResponse } from "next/server";

import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";
import { buildLedgerVerificationReport } from "@/lib/verification/verification-service";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("eventReference" in body) ||
    typeof body.eventReference !== "string" ||
    body.eventReference.length > 200
  ) {
    return NextResponse.json(
      { error: "A valid event reference is required." },
      { status: 400 },
    );
  }

  try {
    const state = await readTrackingState();
    const entryIndex = state.ledgerEntries.findIndex(
      (entry) => entry.eventReference === body.eventReference,
    );
    if (entryIndex < 0) {
      return NextResponse.json(
        { error: "Select an event that has already been recorded in the ledger." },
        { status: 404 },
      );
    }

    const disposableEntries = state.ledgerEntries.map((entry) => ({ ...entry }));
    const entry = disposableEntries[entryIndex];
    disposableEntries[entryIndex] = {
      ...entry,
      eventTimestamp: `${entry.eventTimestamp}.tampered`,
    };
    const disposableReport = await buildLedgerVerificationReport(
      { ...state, ledgerEntries: disposableEntries },
      localHashChainLedger.getStatus(),
    );
    const result = disposableReport.rows.find(
      (row) => row.eventReference === body.eventReference,
    );

    return NextResponse.json(
      {
        eventReference: body.eventReference,
        verificationStatus: result?.status ?? "Integrity mismatch",
        detected: result?.status === "Integrity mismatch",
        workingLedgerUnchanged: true,
        message:
          "A disposable copy was altered. The working demonstration ledger was not changed.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to run the disposable ledger integrity test.", error);
    return NextResponse.json(
      { error: "Unable to run the integrity demonstration." },
      { status: 500 },
    );
  }
}
