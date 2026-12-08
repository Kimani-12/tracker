import { connection } from "next/server";
import { Suspense } from "react";

import { InstitutionalMonitoringDashboard } from "@/components/institutional/institutional-monitoring-dashboard";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";
import {
  buildLedgerVerificationReport,
  dispatchLedgerSubmissions,
} from "@/lib/verification/verification-service";

export default function InstitutionalDashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ assessmentId?: string }>;
}) {
  return (
    <Suspense fallback={<StudentRouteFallback label="institutional dashboard" />}>
      <InstitutionalDashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function InstitutionalDashboardContent({
  searchParams,
}: {
  searchParams?: Promise<{ assessmentId?: string }>;
}) {
  await connection();
  const { assessmentId } = searchParams ? await searchParams : {};
  await dispatchLedgerSubmissions();
  const state = await readTrackingState();
  const verificationReport = await buildLedgerVerificationReport(
    state,
    localHashChainLedger.getStatus(),
  );
  return (
    <InstitutionalMonitoringDashboard
      initialState={state}
      initialVerificationReport={verificationReport}
      initialAssessmentId={assessmentId}
    />
  );
}
