"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Building2,
  CheckCircle2,
  Radio,
  Users,
} from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { departments } from "@/data/demo-data";
import {
  getInstitutionalAssessmentRows,
  getInstitutionalOverview,
} from "@/lib/institutional-monitoring";
import type { InstitutionalAssessmentRow } from "@/lib/institutional-monitoring";
import { formatDemoDate } from "@/lib/academic";
import type {
  LedgerVerificationReport,
  LedgerVerificationRow,
} from "@/lib/verification/ledger-contract";
import type {
  AcademicYear,
  AssessmentStatus,
  EventProcessingLogEntry,
  TrackingState,
} from "@/types/academic";

const years: AcademicYear[] = [1, 2, 3, 4];
const statuses: AssessmentStatus[] = [
  "Published",
  "Processing",
  "Pending",
  "Delayed",
  "Missing",
];

const eventLabels: Record<EventProcessingLogEntry["eventType"], string> = {
  "assessment.created": "Assessment created",
  "participation.confirmed": "Participation confirmed",
  "marks.submitted": "Marks submitted",
  "department.received": "Department receipt confirmed",
  "marks.published": "Mark published",
  "tracking.deadline-simulated": "Demo deadline advanced",
  "tracking.missing-detected": "Missing mark detected",
  "tracking.delay-detected": "Processing delay detected",
};

function isTrackingState(value: unknown): value is TrackingState {
  if (!value || typeof value !== "object") return false;
  const state = value as Record<string, unknown>;
  return (
    state.version === 1 &&
    typeof state.demoClock === "string" &&
    Array.isArray(state.assessments) &&
    Array.isArray(state.registrations) &&
    Array.isArray(state.acceptedEvents) &&
    Array.isArray(state.processingLog) &&
    Array.isArray(state.notifications) &&
    Array.isArray(state.ledgerEntries) &&
    Array.isArray(state.ledgerSubmissions)
  );
}

function isVerificationReport(value: unknown): value is LedgerVerificationReport {
  if (!value || typeof value !== "object") return false;
  const report = value as Record<string, unknown>;
  return (
    typeof report.totalEntries === "number" &&
    typeof report.verifiedEntries === "number" &&
    typeof report.pendingEntries === "number" &&
    typeof report.failedEntries === "number" &&
    Array.isArray(report.rows)
  );
}

function getAssessmentEvidenceStatus(
  rows: LedgerVerificationRow[],
  assessmentId: string,
) {
  const evidence = rows.filter((row) => row.assessmentId === assessmentId);
  if (!evidence.length) {
    return { label: "No accepted event evidence", variant: "outline" as const };
  }
  if (
    evidence.some(
      (row) =>
        row.status === "Integrity mismatch" ||
        row.status === "Verification failed",
    )
  ) {
    return { label: "Verification issue", variant: "missing" as const };
  }
  if (evidence.some((row) => row.status === "Ledger unavailable")) {
    return { label: "Ledger unavailable", variant: "delayed" as const };
  }
  if (evidence.every((row) => row.status === "Verified")) {
    return {
      label: `${evidence.length} event${evidence.length === 1 ? "" : "s"} verified`,
      variant: "published" as const,
    };
  }
  const verified = evidence.filter((row) => row.status === "Verified").length;
  return {
    label: `${verified}/${evidence.length} verified · pending`,
    variant: "pending" as const,
  };
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function getDeadlineLabel(
  row: Pick<InstitutionalAssessmentRow, "record" | "participationConfirmed">,
  demoClock: string,
) {
  const { record, participationConfirmed } = row;
  const expectedBy = record.expectedBy;
  if (!expectedBy) {
    if (record.status === "Published") return "Processing complete";
    if (record.origin === "simulation" && !participationConfirmed) {
      return "Deadline awaits participation confirmation";
    }
    return "Deadline not supplied by fixture";
  }
  const difference = Date.parse(expectedBy) - Date.parse(demoClock);
  if (difference < 0) {
    const days = Math.ceil(Math.abs(difference) / 86_400_000);
    return `Overdue by ${days} day${days === 1 ? "" : "s"}`;
  }
  if (difference === 0) return "Due now";
  const days = Math.ceil(difference / 86_400_000);
  return `Due in ${days} day${days === 1 ? "" : "s"}`;
}

function SelectFilter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
      >
        {children}
      </select>
    </label>
  );
}

function Metric({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: number;
  tone?: "slate" | "teal" | "amber" | "rose" | "blue";
}) {
  const tones = {
    slate: "text-slate-950",
    teal: "text-teal-700",
    amber: "text-amber-700",
    rose: "text-rose-700",
    blue: "text-blue-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs leading-5 text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

export function InstitutionalMonitoringDashboard({
  initialState,
  initialVerificationReport,
  initialAssessmentId,
}: {
  initialState: TrackingState;
  initialVerificationReport: LedgerVerificationReport;
  initialAssessmentId?: string;
}) {
  const [trackingState, setTrackingState] = useState(initialState);
  const [verificationReport, setVerificationReport] = useState(
    initialVerificationReport,
  );
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [departmentId, setDepartmentId] = useState("all");
  const [year, setYear] = useState("all");
  const [semester, setSemester] = useState("all");
  const [unitId, setUnitId] = useState("all");
  const [status, setStatus] = useState("all");
  const [eventOutcome, setEventOutcome] = useState("all");
  const [focusedAssessmentId, setFocusedAssessmentId] = useState(
    initialAssessmentId ?? "",
  );

  useEffect(() => {
    let active = true;
    async function refreshState() {
      try {
        const response = await fetch("/api/tracking/state", { cache: "no-store" });
        const body: unknown = await response.json();
        if (!response.ok || !isTrackingState(body)) {
          throw new Error("The current institutional tracking data could not be loaded.");
        }
        const verificationResponse = await fetch("/api/verification/state", {
          cache: "no-store",
        });
        const verificationBody: unknown = await verificationResponse.json();
        if (!verificationResponse.ok || !isVerificationReport(verificationBody)) {
          throw new Error("The institutional verification state could not be loaded.");
        }
        if (active) {
          setTrackingState(body);
          setVerificationReport(verificationBody);
          setRefreshError(null);
        }
      } catch {
        if (active) {
          setRefreshError("Live demo-state refresh failed. Reload the page to retry.");
        }
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshState();
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const rows = useMemo(
    () => getInstitutionalAssessmentRows(trackingState),
    [trackingState],
  );
  const overview = useMemo(
    () => getInstitutionalOverview(trackingState),
    [trackingState],
  );

  const optionRows = rows.filter(
    ({ department, record }) =>
      (departmentId === "all" || department.id === departmentId) &&
      (year === "all" || record.academicYear === Number(year)) &&
      (semester === "all" || record.semester === semester),
  );
  const unitOptions = Array.from(
    new Map(optionRows.map(({ unit }) => [unit.id, unit])).values(),
  );
  const semesterOptions = Array.from(
    new Set(
      rows
        .filter(
          ({ department, record }) =>
            (departmentId === "all" || department.id === departmentId) &&
            (year === "all" || record.academicYear === Number(year)),
        )
        .map(({ record }) => record.semester),
    ),
  ).sort();
  const filteredRows = optionRows.filter(
    ({ record }) =>
      (unitId === "all" || record.unitId === unitId) &&
      (status === "all" || record.status === status) &&
      (!focusedAssessmentId || record.id === focusedAssessmentId),
  );
  const unresolvedRows = filteredRows.filter(
    ({ record }) => record.status === "Missing" || record.status === "Delayed",
  );
  const log = trackingState.processingLog;
  const processedCount = log.filter((entry) => entry.outcome === "processed").length;
  const rejectedCount = log.filter((entry) => entry.outcome === "rejected").length;
  const duplicateCount = log.filter((entry) => entry.outcome === "duplicate").length;
  const failureCount = log.filter((entry) => entry.outcome === "failed").length;
  const latestSuccess = [...log].reverse().find((entry) => entry.outcome === "processed");
  const recentLog = log
    .filter((entry) => eventOutcome === "all" || entry.outcome === eventOutcome)
    .reverse()
    .slice(0, 10);

  return (
    <div>
      <PageHeading
        eyebrow="Institutional monitoring · Demo view"
        title="Academic marks monitoring"
        description="Monitor assessment progress across the fictional Northstar University dataset. All figures come from the persisted MarkTrial tracking state."
      >
        <Badge variant="info">
          <Radio aria-hidden="true" size={14} />
          Simulated university data
        </Badge>
      </PageHeading>

      {refreshError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {refreshError}
        </div>
      )}

      <section aria-label="Institutional tracking summary" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <Metric label="Students monitored" value={overview.monitoredStudents} tone="blue" />
        <Metric label="Assessments tracked" value={overview.assessments} />
        <Metric label="Published" value={overview.published} tone="teal" />
        <Metric label="Processing" value={overview.processing} tone="amber" />
        <Metric label="Delayed" value={overview.delayed} tone="amber" />
        <Metric label="Missing" value={overview.missing} tone="rose" />
        <Metric label="Historical unresolved" value={overview.historicalUnresolved} tone="rose" />
      </section>

      <section aria-label="Current processing queues" className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <QueueSummary label="Awaiting marks submission" value={overview.awaitingSubmission} />
        <QueueSummary label="Awaiting department processing" value={overview.awaitingDepartment} />
        <QueueSummary label="Past expected deadline" value={overview.overdue} />
        <QueueSummary
          label="Participation confirmed · unpublished"
          value={overview.participationWithoutPublication}
        />
      </section>

      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Department coverage</CardTitle>
            <p className="text-sm text-slate-500">
              Counts are grouped from current tracking records; departments without tracked records show zero.
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {departments.map((department) => {
              const departmentRows = rows.filter(
                (row) => row.department.id === department.id,
              );
              const published = departmentRows.filter(
                (row) => row.record.status === "Published",
              ).length;
              const unresolved = departmentRows.filter(
                (row) =>
                  row.record.status === "Delayed" || row.record.status === "Missing",
              ).length;
              return (
                <button
                  type="button"
                  key={department.id}
                  onClick={() => {
                    setDepartmentId(department.id);
                    setUnitId("all");
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40 ${
                    departmentId === department.id
                      ? "border-blue-300 bg-blue-50/60"
                      : "border-slate-200"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {department.name}
                    </span>
                    <span className="text-xs text-slate-400">{department.code}</span>
                  </span>
                  <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>{departmentRows.length} tracked</span>
                    <span className="text-teal-700">{published} published</span>
                    <span className="text-rose-700">{unresolved} unresolved</span>
                  </span>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-blue-100 bg-blue-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 aria-hidden="true" size={17} className="text-blue-700" />
              Connector health
            </CardTitle>
            <p className="text-sm text-slate-600">
              Simulated university connector · no live institution connected
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">Processed</span>
              <span className="font-semibold text-teal-700">{processedCount}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">Rejected</span>
              <span className="font-semibold text-rose-700">{rejectedCount}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">Duplicates</span>
              <span className="font-semibold text-amber-700">{duplicateCount}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-600">Processor failures</span>
              <span className="font-semibold text-rose-700">{failureCount}</span>
            </div>
            <div className="border-t border-blue-100 pt-3">
              <p className="text-xs text-slate-500">Latest successful event</p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {latestSuccess
                  ? `${eventLabels[latestSuccess.eventType]} · ${formatDateTime(latestSuccess.receivedAt)}`
                  : "No processed events yet"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-5">
        <CardHeader>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="text-base">Assessment monitoring</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Filter by academic context and open a record for its event timeline.
              </p>
            </div>
            <Badge variant="outline">{filteredRows.length} records shown</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {focusedAssessmentId && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2">
              <p className="text-xs text-blue-900">
                Focused on the assessment opened from the presenter scenario.
              </p>
              <button
                type="button"
                onClick={() => setFocusedAssessmentId("")}
                className="text-xs font-medium text-blue-800 underline underline-offset-2"
              >
                Show all records
              </button>
            </div>
          )}
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SelectFilter
              label="Department"
              value={departmentId}
              onChange={(value) => {
                setDepartmentId(value);
                setUnitId("all");
              }}
            >
              <option value="all">All departments</option>
              {departments.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </SelectFilter>
            <SelectFilter
              label="Academic year"
              value={year}
              onChange={(value) => {
                setYear(value);
                setUnitId("all");
              }}
            >
              <option value="all">All years</option>
              {years.map((item) => <option key={item} value={item}>Year {item}</option>)}
            </SelectFilter>
            <SelectFilter
              label="Semester"
              value={semester}
              onChange={(value) => {
                setSemester(value);
                setUnitId("all");
              }}
            >
              <option value="all">All semesters</option>
              {semesterOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </SelectFilter>
            <SelectFilter
              label="Unit"
              value={unitId}
              onChange={setUnitId}
            >
              <option value="all">All units</option>
              {unitOptions.map((item) => (
                <option key={item.id} value={item.id}>{item.code} · {item.name}</option>
              ))}
            </SelectFilter>
            <SelectFilter label="Status" value={status} onChange={setStatus}>
              <option value="all">All statuses</option>
              {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
            </SelectFilter>
          </div>

          {filteredRows.length ? (
            <div className="space-y-3">
              {filteredRows.map((row) => {
                const { record, student, unit, registration, lastConfirmedStage, participationConfirmed, latestLog } = row;
                const evidenceStatus = getAssessmentEvidenceStatus(
                  verificationReport.rows,
                  record.id,
                );
                return (
                <article
                  key={record.id}
                  className="rounded-2xl border border-slate-200 p-4 transition-colors hover:border-slate-300 sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">Year {record.academicYear}</Badge>
                        <Badge variant="outline">{record.semester}</Badge>
                        <StatusBadge status={record.status} />
                        <Badge variant={evidenceStatus.variant}>
                          {evidenceStatus.label}
                        </Badge>
                        {record.academicYear < student.yearOfStudy &&
                          (record.status === "Missing" || record.status === "Delayed") && (
                            <Badge variant="missing">Historical unresolved</Badge>
                          )}
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">
                        {unit.code} · {unit.name} · {record.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {registration.academicYearLabel} · {record.kind}
                      </p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <Detail label="Student reference">
                          {student.admissionNumber ?? student.id} · {student.name}
                        </Detail>
                        <Detail label="Participation">
                          {participationConfirmed
                            ? "Confirmed by simulated source event"
                            : "No participation event confirmed"}
                        </Detail>
                        <Detail label="Last confirmed stage">{lastConfirmedStage}</Detail>
                        <Detail label="Ledger verification">
                          {evidenceStatus.label}
                        </Detail>
                        <Detail label="Latest event">
                          {latestLog
                            ? `${eventLabels[latestLog.eventType]} · ${formatDateTime(latestLog.receivedAt)}`
                            : `Fixture update · ${formatDemoDate(record.lastUpdated)}`}
                        </Detail>
                      </div>
                      <p className="mt-3 text-xs text-slate-500">
                        {getDeadlineLabel(row, trackingState.demoClock)}
                        {record.expectedBy && (
                          <> · Deadline {formatDateTime(record.expectedBy)} UTC</>
                        )}
                      </p>
                    </div>
                    <Link
                      href={`/institutional-dashboard/assessment/${record.id}`}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 px-3 text-sm font-medium text-[#1d4e80] hover:bg-blue-50"
                    >
                      Inspect record
                    </Link>
                  </div>
                </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No matching assessment records</p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust or clear the selected filters to see tracked records.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-5">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Missing &amp; delayed investigation</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Historical records remain visible; registration alone is not treated as participation.
              </p>
            </div>
            <AlertCircle aria-hidden="true" className="mt-1 text-amber-700" size={18} />
          </div>
        </CardHeader>
        <CardContent>
          {unresolvedRows.length ? (
            <div className="space-y-2">
              {unresolvedRows.map((row) => {
                const { record, student, unit } = row;
                return (
                  <Link
                    key={record.id}
                    href={`/institutional-dashboard/assessment/${record.id}`}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 transition-colors hover:border-amber-200 hover:bg-amber-50/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span>
                      <span className="block text-sm font-medium text-slate-800">
                        {unit.code} · {record.title}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        {student.admissionNumber ?? student.id} · Year {record.academicYear} · {record.semester}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusBadge status={record.status} />
                      <span className="text-xs text-slate-500">
                        {getDeadlineLabel(row, trackingState.demoClock)}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              No unresolved records match the current filters.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Incoming event activity</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Processed, rejected, duplicate and failed attempts from the simulated connector.
              </p>
            </div>
            <Activity aria-hidden="true" className="mt-1 text-slate-400" size={18} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-2">
            <ActivityCount label="Processed" value={processedCount} tone="teal" />
            <ActivityCount label="Rejected" value={rejectedCount} tone="rose" />
            <ActivityCount label="Duplicates" value={duplicateCount} tone="amber" />
            <ActivityCount label="Failures" value={failureCount} tone="rose" />
          </div>
          <div className="mb-4 max-w-xs">
            <SelectFilter
              label="Filter event activity"
              value={eventOutcome}
              onChange={setEventOutcome}
            >
              <option value="all">All outcomes</option>
              <option value="processed">Processed</option>
              <option value="rejected">Rejected</option>
              <option value="duplicate">Duplicate</option>
              <option value="failed">Failed</option>
            </SelectFilter>
          </div>
          {recentLog.length ? (
            <ol className="space-y-3">
              {recentLog.map((entry) => {
                const row = rows.find((item) => item.record.id === entry.assessmentId);
                return (
                  <li key={entry.attemptId} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {eventLabels[entry.eventType]}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {row?.student.admissionNumber ?? entry.studentId} · Year {entry.academicYear} · {row?.unit.code ?? entry.unitId}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(entry.receivedAt)} ·{" "}
                          {entry.statusBefore ?? "—"} → {entry.statusAfter ?? "—"}
                        </p>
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
                    {entry.outcome !== "processed" && (
                      <details className="mt-2 text-xs">
                        <summary className="cursor-pointer font-medium text-[#1d4e80]">
                          Inspect processing result
                        </summary>
                        <p className="mt-2 rounded-lg bg-slate-50 p-3 leading-5 text-slate-600">
                          {entry.message}
                        </p>
                      </details>
                    )}
                    {row && (
                      <Link
                        href={`/institutional-dashboard/assessment/${entry.assessmentId}`}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1d4e80] hover:text-[#142b4a]"
                      >
                        Open assessment history
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              <Users aria-hidden="true" className="mb-2 text-slate-400" size={18} />
              {log.length
                ? "No events match the selected outcome filter."
                : "No events have been received by the simulated connector yet."}
            </div>
          )}
          <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 aria-hidden="true" size={14} />
            This page refreshes its demo-state snapshot automatically every five seconds.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function QueueSummary({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <span className="text-xs leading-5 text-slate-600">{label}</span>
      <span className="text-lg font-semibold text-slate-900">{value}</span>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 truncate text-xs leading-5 text-slate-700">{children}</p>
    </div>
  );
}

function ActivityCount({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "teal" | "rose" | "amber";
}) {
  const tones = {
    teal: "border-teal-100 bg-teal-50 text-teal-800",
    rose: "border-rose-100 bg-rose-50 text-rose-800",
    amber: "border-amber-100 bg-amber-50 text-amber-800",
  };
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${tones[tone]}`}>
      <span>{label}</span>
      <span className="font-semibold">{value}</span>
    </span>
  );
}
