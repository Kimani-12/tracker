import { connection, NextResponse } from "next/server";

import { readTrackingState } from "@/lib/tracking/demo-state-store";
import {
  buildLedgerVerificationReport,
} from "@/lib/verification/verification-service";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";

export async function GET() {
  await connection();
  try {
    const state = await readTrackingState();
    return NextResponse.json(
      await buildLedgerVerificationReport(
        state,
        localHashChainLedger.getStatus(),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to read MarkTrial verification state.", error);
    return NextResponse.json(
      { error: "Unable to load ledger verification state." },
      { status: 500 },
    );
  }
}
