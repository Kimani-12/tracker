import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PageHeading } from "@/components/page-heading";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { AssessmentTimeline } from "@/components/student/assessment-timeline";
import { ReportMissingMarkButton } from "@/components/student/report-missing-mark-button";
import { LedgerEvidenceList } from "@/components/verification/ledger-evidence-list";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatDemoDate,
  getUnitCode,
  getUnitName,
} from "@/lib/academic";
import {
  getAssessmentRecord,
  getAssessmentWorkflow,
  getLastConfirmedStageLabel,
  getUnitRegistration,
  isUnresolvedStatus,
} from "@/lib/student-journey";
import { longitudinalAssessmentRecords } from "@/data/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";
import {
  buildLedgerVerificationReport,
  getAssessmentLedgerRows,
} from "@/lib/verification/verification-service";

export function generateStaticParams() {
  return longitudinalAssessmentRecords.map((record) => ({
    assessmentId: record.id,
  }));
}

export default function AssessmentTrackingPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  return (
    <Suspense fallback={<StudentRouteFallback label="assessment tracking history" />}>
      <AssessmentTrackingContent params={params} />
    </Suspense>
  );
}

async function AssessmentTrackingContent({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  await connection();
  const { assessmentId } = await params;
  const state = await readTrackingState();
  const record = getAssessmentRecord(assessmentId, state);
  if (!record) notFound();

  const workflow = getAssessmentWorkflow(record);
  if (!workflow) {
    throw new Error(`Assessment ${record.id} references an unknown workflow.`);
  }

  const registration = getUnitRegistration(record.unitId, state);
  if (!registration) {
    throw new Error(`Assessment ${record.id} references an unknown unit registration.`);
  }

  const unresolved = isUnresolvedStatus(record.status);
  const ledgerRows = getAssessmentLedgerRows(
    await buildLedgerVerificationReport(state, localHashChainLedger.getStatus()),
    record.id,
  );

  return (
    <div>
      <Link
        href={`/student-portal/unit/${record.unitId}`}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#17385f]"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        {getUnitCode(record.unitId)} assessment history
      </Link>
      <PageHeading
        eyebrow={`Year ${record.academicYear} · ${record.semester}`}
        title={record.title}
        description={`${getUnitCode(record.unitId)} · ${getUnitName(record.unitId)} · ${record.kind}`}
      >
        <StatusBadge status={record.status} />
      </PageHeading>

      <div className="mb-5 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Record details</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Read-only information from the simulated source.</p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Academic year</p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                Year {record.academicYear} · {registration.academicYearLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Semester</p>
              <p className="mt-1 text-sm font-medium text-slate-800">{record.semester}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Assessment date</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
                <CalendarDays aria-hidden="true" size={14} className="text-slate-400" />
                {record.assessmentDate
                  ? formatDemoDate(record.assessmentDate)
                  : "Not provided by simulated source"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Last source update</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
                <Clock3 aria-hidden="true" size={14} className="text-slate-400" />
                {formatDemoDate(record.lastUpdated)}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">Published mark</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {record.status === "Published" && record.mark !== undefined
                  ? `${record.mark}%`
                  : "Not shown — no published mark in the simulated source"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className={unresolved ? "border-amber-200 bg-amber-50/40" : ""}>
          <CardHeader>
            <CardTitle className="text-base">
              {unresolved ? "Follow up on this record" : "Tracking status"}
            </CardTitle>
            <p className="mt-1 text-sm text-slate-500">
              The assessment remains in its historical year until an update is confirmed.
            </p>
          </CardHeader>
          <CardContent>
            <Badge variant={unresolved ? (record.status === "Missing" ? "missing" : "delayed") : "outline"}>
              {record.status}
            </Badge>
            <p className="mt-3 text-sm leading-6 text-slate-700">
              Last confirmed stage:{" "}
              <span className="font-semibold">{getLastConfirmedStageLabel(record)}</span>
            </p>
            {unresolved && (
              <div className="mt-4 border-t border-amber-200 pt-4">
                <ReportMissingMarkButton assessmentId={record.id} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mb-5">
        <LedgerEvidenceList rows={ledgerRows} />
      </div>
      <AssessmentTimeline record={record} workflow={workflow} />
      <p className="mt-4 text-xs leading-5 text-slate-400">
        Workflow stages are examples only and are configurable; this demo does not contact a department or university system.
      </p>
    </div>
  );
}
