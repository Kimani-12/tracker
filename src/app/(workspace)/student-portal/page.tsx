import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CircleAlert,
  GraduationCap,
  LockKeyhole,
} from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { NotificationFeed } from "@/components/student/notification-feed";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { departments } from "@/data/demo-data";
import { getStatusCounts } from "@/lib/student-journey";
import type { AcademicYear } from "@/types/academic";
import { getJourneyStudent } from "@/lib/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";

const academicYears: AcademicYear[] = [1, 2, 3, 4];

export default function StudentPortalPage() {
  return (
    <Suspense fallback={<StudentRouteFallback label="academic journey" />}>
      <StudentPortalContent />
    </Suspense>
  );
}

async function StudentPortalContent() {
  await connection();
  const state = await readTrackingState();
  const student = getJourneyStudent();
  if (!student) throw new Error("The fictional student profile is missing from demo data.");

  const department = departments.find((item) => item.id === student.departmentId);
  const studentRecords = state.assessments.filter(
    (record) => record.studentId === student.id,
  );
  const studentRegistrations = state.registrations.filter(
    (registration) => registration.studentId === student.id,
  );
  const summary = getStatusCounts(studentRecords, studentRegistrations);
  const unresolvedCount = summary.delayed;

  return (
    <div>
      <PageHeading
        eyebrow="Student portal"
        title="My Academic Journey"
        description="Follow assessment records across every year of study. Registrations shown here are imported from simulated university records."
      >
        <Badge variant="outline" className="self-start rounded-lg px-3 py-2">
          <LockKeyhole aria-hidden="true" size={13} />
          Fictional student profile
        </Badge>
      </PageHeading>

      <Card className="mb-5 overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-[#17385f] via-[#3577ad] to-teal-400" />
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf3fa] text-lg font-semibold text-[#17385f]">
              AM
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-950">{student.name}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {student.admissionNumber} · {student.programme}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Year {student.yearOfStudy} · {department?.name ?? "Department unavailable"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Badge variant="info">
              <GraduationCap aria-hidden="true" size={14} />
              Year {student.yearOfStudy} of 4
            </Badge>
            <Badge variant="outline">Read only</Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-5">
        <CardContent className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 sm:gap-6 sm:p-6">
          <div>
            <p className="text-sm text-slate-500">Expected assessment records</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">{studentRecords.length}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Marks published</p>
            <p className="mt-1 text-2xl font-semibold text-teal-700">{summary.published}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Pending / processing</p>
            <p className="mt-1 text-2xl font-semibold text-amber-700">{summary.pending}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Missing or delayed</p>
            <p className={`mt-1 text-2xl font-semibold ${unresolvedCount ? "text-rose-700" : "text-slate-900"}`}>
              {unresolvedCount}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6 border-amber-200 bg-amber-50/60">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700">
              <CircleAlert aria-hidden="true" size={18} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-amber-950">Missing &amp; Delayed Marks</h2>
              <p className="mt-1 text-sm leading-5 text-amber-900/75">
                {unresolvedCount
                  ? `${unresolvedCount} unresolved records remain visible, including a Year 1 mark.`
                  : "No unresolved marks in this demo history."}
              </p>
            </div>
          </div>
          <Link
            href="/student-portal/missing-marks"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#17385f] hover:text-[#102944]"
          >
            Review unresolved marks <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Four-year academic history</CardTitle>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Open a year to review imported units and follow each assessment record.
              </p>
            </div>
            <BookOpen aria-hidden="true" className="mt-1 text-slate-400" size={19} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {academicYears.map((year) => {
              const registrations = studentRegistrations.filter(
                (registration) =>
                  registration.studentId === student.id &&
                  registration.academicYear === year,
              );
              const yearRecords = studentRecords.filter(
                (record) => record.academicYear === year,
              );
              const publishedCount = yearRecords.filter(
                (record) => record.status === "Published",
              ).length;
              const academicYearLabel =
                registrations[0]?.academicYearLabel ?? "Academic year unavailable";

              return (
                <Link
                  key={year}
                  href={`/student-portal/year/${year}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#a9bfd6] hover:bg-[#f8fbff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3577ad]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-[#edf3fa] text-sm font-semibold text-[#17385f]">
                      {year}
                    </div>
                    {year === student.yearOfStudy && <Badge variant="info">Current</Badge>}
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-900">Year {year}</h3>
                  <p className="mt-1 text-sm text-slate-500">{academicYearLabel}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    {registrations.length} units · {yearRecords.length} expected assessments
                  </p>
                  <p className="mt-1 text-xs text-teal-700">{publishedCount} marks published</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1d4e80]">
                    Open year <ArrowUpRight aria-hidden="true" size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-400">
            Unit registrations are sample records from a simulated university source. Course registration is not part of MarkTrial.
          </p>
        </CardContent>
      </Card>

      <NotificationFeed
        state={state}
        notifications={state.notifications
          .filter((notification) => notification.studentId === student.id)
          .slice(0, 3)}
        compact
      />
      <Link
        href="/student-portal/notifications"
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#1d4e80] hover:text-[#142b4a]"
      >
        View all notifications <ArrowRight aria-hidden="true" size={16} />
      </Link>
    </div>
  );
}
