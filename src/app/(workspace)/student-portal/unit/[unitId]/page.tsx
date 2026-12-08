import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, FileClock } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PageHeading } from "@/components/page-heading";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDemoDate, getUnitCode } from "@/lib/academic";
import { getUnitJourneySummary } from "@/lib/student-journey";
import { longitudinalAssessmentRecords } from "@/data/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";

export function generateStaticParams() {
  return Array.from(
    new Set(longitudinalAssessmentRecords.map((record) => record.unitId)),
  ).map((unitId) => ({ unitId }));
}

export default function UnitTrackingPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  return (
    <Suspense fallback={<StudentRouteFallback label="unit assessment history" />}>
      <UnitTrackingContent params={params} />
    </Suspense>
  );
}

async function UnitTrackingContent({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  await connection();
  const { unitId } = await params;
  const state = await readTrackingState();
  const summary = getUnitJourneySummary(unitId, state);
  if (!summary) notFound();

  const { registration, unit, records, published, pending, processing, delayed } = summary;

  return (
    <div>
      <Link
        href={`/student-portal/year/${registration.academicYear}`}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#17385f]"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Year {registration.academicYear} academic history
      </Link>
      <PageHeading
        eyebrow={`Year ${registration.academicYear} · ${registration.semester}`}
        title={`${getUnitCode(unit.id)} · ${unit.name}`}
        description={`Assessment tracking for ${registration.academicYearLabel}. This read-only history comes from simulated university records.`}
      >
        <Badge variant="outline">Imported registration</Badge>
      </PageHeading>

      <Card className="mb-5">
        <CardContent className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 sm:gap-6 sm:p-6 xl:grid-cols-5">
          <div>
            <p className="text-sm text-slate-500">Expected records</p>
            <p className="mt-1 text-xl font-semibold text-slate-950">{registration.expectedAssessments}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Published</p>
            <p className="mt-1 text-xl font-semibold text-teal-700">{published}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Pending</p>
            <p className="mt-1 text-xl font-semibold text-amber-700">{pending}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Processing</p>
            <p className="mt-1 text-xl font-semibold text-blue-700">{processing}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Delayed / missing</p>
            <p className="mt-1 text-xl font-semibold text-rose-700">{delayed}</p>
          </div>
        </CardContent>
      </Card>

      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-950">Assessment tracking history</h2>
        <p className="mt-1 text-sm text-slate-500">
          Marks appear only after official publication in the simulated source.
        </p>
      </div>

      <div className="space-y-3">
        {records.map((record) => (
          <Card key={record.id}>
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <FileClock aria-hidden="true" size={17} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">{record.title}</h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>{record.kind}</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays aria-hidden="true" size={13} />
                      {record.assessmentDate
                        ? formatDemoDate(record.assessmentDate)
                        : "Date not provided"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-right">
                  <StatusBadge status={record.status} />
                  <p className="mt-1.5 text-xs text-slate-500">
                    {record.status === "Published" && record.mark !== undefined
                      ? `Published mark · ${record.mark}%`
                      : "Mark not published"}
                  </p>
                </div>
                <Link
                  href={`/student-portal/assessment/${record.id}`}
                  aria-label={`View tracking history for ${record.title}`}
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#17385f]"
                >
                  <ArrowRight aria-hidden="true" size={17} />
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
