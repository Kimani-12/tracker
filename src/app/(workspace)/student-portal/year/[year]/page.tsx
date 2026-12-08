import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, FileClock } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { PageHeading } from "@/components/page-heading";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getUnitCode } from "@/lib/academic";
import {
  getStatusCounts,
  getUnitJourneySummary,
  getYearRegistrations,
} from "@/lib/student-journey";
import type { AcademicYear } from "@/types/academic";
import { getStudentRecords } from "@/lib/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";

const academicYears: AcademicYear[] = [1, 2, 3, 4];

function isAcademicYear(value: number): value is AcademicYear {
  return academicYears.some((year) => year === value);
}

export function generateStaticParams() {
  return academicYears.map((year) => ({ year: String(year) }));
}

export default function AcademicYearPage({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  return (
    <Suspense fallback={<StudentRouteFallback label="academic year" />}>
      <AcademicYearContent params={params} />
    </Suspense>
  );
}

async function AcademicYearContent({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  await connection();
  const { year: yearParam } = await params;
  const yearValue = Number(yearParam);
  if (!isAcademicYear(yearValue)) notFound();
  const year = yearValue;
  const state = await readTrackingState();
  const registrations = getYearRegistrations(year, state);
  if (registrations.length === 0) notFound();

  const summaries = registrations
    .map((registration) => getUnitJourneySummary(registration.unitId, state))
    .filter((summary) => summary !== undefined);
  const records = getStudentRecords(state).filter((record) => record.academicYear === year);
  const counts = getStatusCounts(records, registrations);
  const yearLabel = registrations[0].academicYearLabel;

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
        eyebrow="Academic history"
        title={`Year ${year}`}
        description={`Review assessment tracking for ${yearLabel}. These units come from simulated university registration records.`}
      >
        <Badge variant={year === 3 ? "info" : "outline"}>
          {year === 3 ? "Current year" : year < 3 ? "Historical year" : "Planned year"}
        </Badge>
      </PageHeading>

      <Card className="mb-5">
        <CardContent className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 sm:gap-6 sm:p-6 xl:grid-cols-5">
          <div>
            <p className="text-sm text-slate-500">Registered units</p>
            <p className="mt-1 text-xl font-semibold text-slate-950">{summaries.length}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Expected assessments</p>
            <p className="mt-1 text-xl font-semibold text-slate-950">{records.length}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Published marks</p>
            <p className="mt-1 text-xl font-semibold text-teal-700">{counts.published}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Pending / processing</p>
            <p className="mt-1 text-xl font-semibold text-amber-700">{counts.pending}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Delayed or missing</p>
            <p className="mt-1 text-xl font-semibold text-rose-700">{counts.delayed}</p>
          </div>
        </CardContent>
      </Card>

      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Registered units</h2>
          <p className="mt-1 text-sm text-slate-500">
            Open any unit for its assessment-by-assessment history.
          </p>
        </div>
        <Badge variant="outline">{records.length} records</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {summaries.map(({ registration, unit, records: unitRecords, published, pending, processing, delayed }) => (
          <Card key={registration.id} className="overflow-hidden">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="info">{getUnitCode(unit.id)}</Badge>
                    <Badge variant="outline">{registration.semester}</Badge>
                  </div>
                  <CardTitle className="mt-3 text-base">{unit.name}</CardTitle>
                  <p className="mt-1 text-sm text-slate-500">
                    {registration.academicYearLabel}
                  </p>
                </div>
                <BookOpen aria-hidden="true" className="mt-1 shrink-0 text-slate-400" size={19} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-3 xl:grid-cols-5">
                <div><p className="text-xs text-slate-500">Expected</p><p className="mt-1 text-sm font-semibold text-slate-800">{registration.expectedAssessments}</p></div>
                <div><p className="text-xs text-slate-500">Published</p><p className="mt-1 text-sm font-semibold text-teal-700">{published}</p></div>
                <div><p className="text-xs text-slate-500">Pending</p><p className="mt-1 text-sm font-semibold text-amber-700">{pending}</p></div>
                <div><p className="text-xs text-slate-500">Processing</p><p className="mt-1 text-sm font-semibold text-blue-700">{processing}</p></div>
                <div><p className="text-xs text-slate-500">Delayed / missing</p><p className="mt-1 text-sm font-semibold text-rose-700">{delayed}</p></div>
              </div>

              <ul className="mb-4 divide-y divide-slate-100">
                {unitRecords.map((record) => (
                  <li key={record.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
                      <FileClock aria-hidden="true" className="shrink-0 text-slate-400" size={15} />
                      <span className="truncate">{record.title}</span>
                    </span>
                    <StatusBadge status={record.status} />
                  </li>
                ))}
              </ul>

              <Link
                href={`/student-portal/unit/${unit.id}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1d4e80] hover:text-[#142b4a]"
              >
                Open unit tracking <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="mt-5 text-xs leading-5 text-slate-400">
        MarkTrial displays simulated registration data for monitoring only; course enrolment and assessment administration remain in university systems.
      </p>
    </div>
  );
}
