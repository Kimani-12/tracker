import { connection } from "next/server";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { Suspense } from "react";

import { PageHeading } from "@/components/page-heading";
import { ReportMissingMarkButton } from "@/components/student/report-missing-mark-button";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatDemoDate,
  getUnitCode,
  getUnitName,
} from "@/lib/academic";
import {
  formatOutstandingDuration,
  getLastConfirmedStageLabel,
  isUnresolvedStatus,
} from "@/lib/student-journey";
import {
  getUnitRegistration,
  getStudentRecords,
} from "@/lib/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";

export default function MissingMarksPage() {
  return (
    <Suspense fallback={<StudentRouteFallback label="missing marks" />}>
      <MissingMarksContent />
    </Suspense>
  );
}

async function MissingMarksContent() {
  await connection();
  const state = await readTrackingState();
  const unresolvedRecords = getStudentRecords(state)
    .filter((record) => isUnresolvedStatus(record.status))
    .sort(
      (left, right) =>
        left.academicYear - right.academicYear ||
        left.assessmentDate?.localeCompare(right.assessmentDate ?? "") ||
        0,
    );

  return (
    <div>
      <Link
        href="/student-portal"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#17385f]"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        My Academic Journey
      </Link>
      <PageHeading
        eyebrow="Student follow-up"
        title="Missing & Delayed Marks"
        description="Review unresolved assessment records, including marks from earlier years. Historical records remain visible until the simulated source confirms an update."
      >
        <Badge variant={unresolvedRecords.length ? "missing" : "published"}>
          {unresolvedRecords.length} unresolved
        </Badge>
      </PageHeading>

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
        <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-amber-700" size={18} />
        <p className="text-sm leading-6 text-amber-950/80">
          These examples are based on fictional dates and statuses. Reporting creates a local demo reference only; it does not contact a department.
        </p>
      </div>

      {unresolvedRecords.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-500">
            No missing or delayed marks in this fictional student history.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {unresolvedRecords.map((record) => {
            const registration = getUnitRegistration(record.unitId, state);
            if (!registration) {
              throw new Error(`Assessment ${record.id} references an unknown unit registration.`);
            }

            return (
              <Card key={record.id} className="overflow-hidden">
                <div
                  className={`h-1 ${
                    record.status === "Missing" ? "bg-rose-400" : "bg-orange-400"
                  }`}
                />
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">Year {record.academicYear}</Badge>
                        <Badge variant="outline">{record.semester}</Badge>
                        <StatusBadge status={record.status} />
                      </div>
                      <h2 className="mt-3 text-base font-semibold text-slate-950">
                        {getUnitCode(record.unitId)} · {getUnitName(record.unitId)}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {record.title} · {record.kind}
                      </p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Last confirmed stage</p>
                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {getLastConfirmedStageLabel(record)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Outstanding since</p>
                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatDemoDate(record.lastConfirmedAt)} ·{" "}
                            {formatOutstandingDuration(record.lastConfirmedAt, state.demoClock)}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-slate-400">
                        Academic year {registration.academicYearLabel}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-3 lg:w-56">
                      <ReportMissingMarkButton assessmentId={record.id} />
                      <Link
                        href={`/student-portal/assessment/${record.id}`}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#1d4e80] hover:text-[#142b4a]"
                      >
                        View tracking history <ArrowRight aria-hidden="true" size={15} />
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="mt-5 flex items-center gap-2 text-xs leading-5 text-slate-400">
        <Clock3 aria-hidden="true" size={14} />
        Advancing to a later year does not resolve or remove an earlier mark.
      </p>
    </div>
  );
}
