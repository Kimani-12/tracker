import { NextResponse } from "next/server";

import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";
import {
  buildLedgerVerificationReport,
  dispatchLedgerSubmissions,
} from "@/lib/verification/verification-service";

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

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "A valid optional event reference is required." },
      { status: 400 },
    );
  }
  const referenceValue =
    "eventReference" in body ? body.eventReference : undefined;
  if (
    referenceValue !== undefined &&
    (typeof referenceValue !== "string" || referenceValue.length > 200)
  ) {
    return NextResponse.json(
      { error: "A valid optional event reference is required." },
      { status: 400 },
    );
  }

  try {
    const eventReference =
      typeof referenceValue === "string" ? referenceValue : undefined;
    const state = await readTrackingState();
    if (
      eventReference &&
      !state.ledgerSubmissions.some(
        (submission) => submission.eventReference === eventReference,
      )
    ) {
      return NextResponse.json(
        { error: "No retryable ledger submission exists for that event." },
        { status: 404 },
      );
    }

    await dispatchLedgerSubmissions(eventReference);
    const updatedState = await readTrackingState();
    return NextResponse.json(
      await buildLedgerVerificationReport(
        updatedState,
        localHashChainLedger.getStatus(),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to retry MarkTrial ledger submissions.", error);
    return NextResponse.json(
      { error: "Unable to retry the ledger submission." },
      { status: 500 },
    );
  }
}
