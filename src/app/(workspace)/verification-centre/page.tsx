import { Suspense } from "react";
import { connection } from "next/server";

import { StudentRouteFallback } from "@/components/student/route-fallback";
import { VerificationCentre } from "@/components/verification/verification-centre";
import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";
import {
  buildLedgerVerificationReport,
  dispatchLedgerSubmissions,
} from "@/lib/verification/verification-service";

export default function VerificationCentrePage({
  searchParams,
}: {
  searchParams?: Promise<{ eventReference?: string }>;
}) {
  return (
    <Suspense fallback={<StudentRouteFallback label="verification centre" />}>
      <VerificationCentreContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerificationCentreContent({
  searchParams,
}: {
  searchParams?: Promise<{ eventReference?: string }>;
}) {
  await connection();
  const { eventReference } = searchParams ? await searchParams : {};
  await dispatchLedgerSubmissions();
  const state = await readTrackingState();
  const report = await buildLedgerVerificationReport(
    state,
    localHashChainLedger.getStatus(),
  );

  return (
    <VerificationCentre
      initialReport={report}
      initialEventReference={eventReference}
    />
  );
}
