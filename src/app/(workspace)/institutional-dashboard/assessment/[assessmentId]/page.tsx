import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Clock3, UserRound } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PageHeading } from "@/components/page-heading";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LedgerEvidenceList } from "@/components/verification/ledger-evidence-list";
import { getInstitutionalAssessmentRows } from "@/lib/institutional-monitoring";
import { assessmentWorkflows, longitudinalAssessmentRecords } from "@/data/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { localHashChainLedger } from "@/lib/verification/local-hash-chain-adapter";
import {
  buildLedgerVerificationReport,
  getAssessmentLedgerRows,
} from "@/lib/verification/verification-service";
import type {
  EventProcessingLogEntry,
  TrackingEventType,
  TrackingState,
} from "@/types/academic";

const stageEventTypes: Record<string, TrackingEventType> = {
  scheduled: "assessment.created",
  participation_confirmed: "participation.confirmed",
  marks_submitted: "marks.submitted",
  department_received: "department.received",
  results_published: "marks.published",
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function getStageState(
  stageId: string,
  stageIndex: number,
  record: TrackingState["assessments"][number],
  acceptedEvents: TrackingState["acceptedEvents"],
  attempts: EventProcessingLogEntry[],
  lastConfirmedIndex: number,
) {
  const eventType = stageEventTypes[stageId];
  const event = acceptedEvents.find(
    (item) => item.assessmentId === record.id && item.type === eventType,
  );
  if (event) {
    return {
      state: "confirmed",
      time: event.receivedAt,
      detail: "Confirmed by an accepted event from the simulated source.",
    };
  }

  const rejectedAttempt = attempts.find(
    (attempt) => attempt.eventType === eventType && attempt.outcome === "rejected",
  );
  if (rejectedAttempt) {
    return {
      state: "rejected",
      time: rejectedAttempt.receivedAt,
      detail: rejectedAttempt.message,
    };
  }

  if (record.origin === "fixture") {
    if (stageIndex <= lastConfirmedIndex) {
      return {
        state: "fixture",
        time: stageId === record.lastConfirmedStageId ? record.lastConfirmedAt : undefined,
        detail: "Reported by the fictional source fixture; no individual event was retained.",
      };
    }
    if (stageId === record.outstandingStageId) {
      return {
        state: "outstanding",
        time: undefined,
        detail: "The fixture identifies this as the next outstanding stage.",
      };
    }
  } else if (stageId === record.outstandingStageId) {
    return {
      state: "outstanding",
      time: undefined,
      detail: "Waiting for a corresponding source event.",
    };
  }

  return {
    state: "not-received",
    time: undefined,
    detail: "No event for this stage has been received.",
  };
}

export function generateStaticParams() {
  return longitudinalAssessmentRecords.map((record) => ({
    assessmentId: record.id,
  }));
}

export default function InstitutionalAssessmentPage({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  return (
    <Suspense fallback={<StudentRouteFallback label="institutional assessment detail" />}>
      <InstitutionalAssessmentContent params={params} />
    </Suspense>
  );
}

async function InstitutionalAssessmentContent({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  await connection();
  const { assessmentId } = await params;
  const state = await readTrackingState();
  const row = getInstitutionalAssessmentRows(state).find(
    (item) => item.record.id === assessmentId,
  );
  if (!row) notFound();

  const { record, student, unit, department, registration } = row;
  const workflow = assessmentWorkflows.find(
    (item) => item.id === record.workflowId,
  );
  if (!workflow) {
    throw new Error(`Assessment ${record.id} references an unknown workflow.`);
  }
  const attempts = state.processingLog.filter(
    (entry) => entry.assessmentId === record.id,
  );
  const lastConfirmedIndex = workflow.stages.findIndex(
    (stage) => stage.id === record.lastConfirmedStageId,
  );
  if (lastConfirmedIndex < 0) {
    throw new Error(`Assessment ${record.id} references an unknown workflow stage.`);
  }
  const participationConfirmed =
    Boolean(record.participationConfirmedAt) ||
    state.acceptedEvents.some(
      (event) =>
        event.assessmentId === record.id &&
        event.type === "participation.confirmed",
    );
  const ledgerRows = getAssessmentLedgerRows(
    await buildLedgerVerificationReport(state, localHashChainLedger.getStatus()),
    record.id,
  );

  return (
    <div>
      <Link
        href="/institutional-dashboard"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#17385f]"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Institutional monitoring
      </Link>
      <PageHeading
        eyebrow={`Year ${record.academicYear} · ${record.semester}`}
        title={`${unit.code} · ${record.title}`}
        description={`${unit.name} · ${record.kind} · ${department.name}`}
      >
        <StatusBadge status={record.status} />
      </PageHeading>

      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Institutional record</CardTitle>
            <p className="text-sm text-slate-500">
              Read-only tracking details from the persisted demo state.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <RecordField label="Student reference">
              <span className="inline-flex items-center gap-1.5">
                <UserRound aria-hidden="true" size={14} />
                {student.admissionNumber ?? student.id} · {student.name}
              </span>
            </RecordField>
            <RecordField label="Academic year">
              Year {record.academicYear} · {registration.academicYearLabel}
            </RecordField>
            <RecordField label="Department">
              {department.name} · {department.code}
            </RecordField>
            <RecordField label="Participation confirmation">
              {participationConfirmed
                ? "Confirmed by a simulated source event"
                : "No participation event confirmed"}
            </RecordField>
            <RecordField label="Last confirmed processing stage">
              {row.lastConfirmedStage}
            </RecordField>
            <RecordField label="Last tracking update">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 aria-hidden="true" size={14} />
                {formatDateTime(record.lastUpdated)}
              </span>
            </RecordField>
            <RecordField label="Expected deadline">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock aria-hidden="true" size={14} />
                {record.expectedBy
                  ? `${formatDateTime(record.expectedBy)} UTC`
                  : record.status === "Published"
                    ? "Not applicable — processing complete"
                    : record.origin === "simulation" && !participationConfirmed
                      ? "Not set until participation is confirmed"
                      : "Not supplied by fixture"}
              </span>
            </RecordField>
            <RecordField label="Published mark">
              {record.status === "Published" && record.mark !== undefined
                ? `${record.mark}%`
                : "Not published"}
            </RecordField>
          </CardContent>
        </Card>

        <Card className="border-blue-100 bg-blue-50/40">
          <CardHeader>
            <CardTitle className="text-base">Demo source state</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Badge variant={record.origin === "simulation" ? "info" : "outline"}>
              {record.origin === "simulation" ? "Simulation-generated record" : "Fictional source fixture"}
            </Badge>
            <p className="text-sm leading-6 text-slate-700">
              {record.origin === "simulation"
                ? "Stages are driven by accepted simulated source events. A rejected event does not confirm its stage."
                : "This sample fixture has stage summaries but no retained event-by-event history or participation confirmation event."}
            </p>
            <p className="text-xs leading-5 text-slate-500">
              Demo clock: {formatDateTime(state.demoClock)} UTC
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-5">
        <CardHeader>
          <CardTitle className="text-base">Assessment processing timeline</CardTitle>
          <p className="text-sm text-slate-500">
            A missing event remains distinct from an event that was received and rejected.
          </p>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {workflow.stages.map((stage, index) => {
              const stageState = getStageState(
                stage.id,
                index,
                record,
                state.acceptedEvents,
                attempts,
                lastConfirmedIndex,
              );
              const style =
                stageState.state === "confirmed"
                  ? "border-teal-200 bg-teal-50/60"
                  : stageState.state === "rejected"
                    ? "border-rose-200 bg-rose-50/60"
                    : stageState.state === "outstanding"
                      ? "border-amber-200 bg-amber-50/60"
                      : "border-slate-200 bg-white";
              const badgeVariant =
                stageState.state === "confirmed"
                  ? "published"
                  : stageState.state === "rejected"
                    ? "missing"
                    : stageState.state === "outstanding"
                      ? "pending"
                      : "outline";
              const statusLabel =
                stageState.state === "confirmed"
                  ? "Confirmed event"
                  : stageState.state === "fixture"
                    ? "Fixture snapshot"
                    : stageState.state === "rejected"
                      ? "Rejected attempt"
                      : stageState.state === "outstanding"
                        ? "Outstanding"
                        : "Not yet received";
              return (
                <li key={stage.id} className={`rounded-xl border p-4 ${style}`}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-slate-600">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-800">{stage.label}</h3>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          {record.origin === "fixture" &&
                          stage.id === "participation_confirmed"
                            ? "Fixture stage label only; attendance has no retained participation event."
                            : stage.description}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">{stageState.detail}</p>
                        {stageState.time && (
                          <p className="mt-1 text-xs font-medium text-slate-600">
                            {formatDateTime(stageState.time)}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={badgeVariant}>{statusLabel}</Badge>
                  </div>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Received event history</CardTitle>
          <p className="text-sm text-slate-500">
            Rejections and duplicate attempts are retained for accountability.
          </p>
        </CardHeader>
        <CardContent>
          {attempts.length ? (
            <ol className="space-y-3">
              {[...attempts].reverse().map((entry) => (
                <li key={entry.attemptId} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{entry.eventType}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDateTime(entry.receivedAt)} · {entry.sourceName}
                      </p>
                      <p className="mt-2 text-sm leading-5 text-slate-600">{entry.message}</p>
                    </div>
                    <Badge
                      variant={
                        entry.outcome === "processed"
                          ? "published"
                          : entry.outcome === "duplicate"
                            ? "pending"
                            : "missing"
                      }
                    >
                      {entry.outcome}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Status: {entry.statusBefore ?? "—"} → {entry.statusAfter ?? "—"}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              No individual event records are retained for this source fixture.
            </p>
          )}
        </CardContent>
      </Card>
      <div className="mt-5">
        <LedgerEvidenceList rows={ledgerRows} />
      </div>
    </div>
  );
}

function RecordField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium leading-6 text-slate-800">{children}</p>
    </div>
  );
}
