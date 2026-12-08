import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileStack,
  PlugZap,
} from "lucide-react";
import Link from "next/link";

import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { academicUnits, institution, students } from "@/data/demo-data";
import { getUnitCode } from "@/lib/academic";
import { getInstitutionalAssessmentRows, getInstitutionalOverview } from "@/lib/institutional-monitoring";
import { readTrackingState } from "@/lib/tracking/demo-state-store";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import type { EventProcessingLogEntry, TrackingState } from "@/types/academic";

const activityLabels: Record<string, string> = {
  "assessment.created": "Assessment record received",
  "participation.confirmed": "Participation confirmed",
  "marks.submitted": "Marks submitted",
  "department.received": "Department receipt confirmed",
  "marks.published": "Results published",
  "tracking.deadline-simulated": "Demo clock advanced",
  "tracking.missing-detected": "Missing mark identified",
  "tracking.delay-detected": "Processing delay identified",
};

function activityTone(entry: EventProcessingLogEntry) {
  if (entry.outcome === "processed") return "bg-teal-500";
  if (entry.outcome === "duplicate") return "bg-amber-500";
  return "bg-rose-500";
}

function formatActivityTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function OverviewContent({ state }: { state: TrackingState }) {
  const overview = getInstitutionalOverview(state);
  const rows = getInstitutionalAssessmentRows(state);
  const recentActivity = state.processingLog.slice(-5).reverse();
  const recentRecords = [...rows]
    .sort((left, right) => right.record.lastUpdated.localeCompare(left.record.lastUpdated))
    .slice(0, 5);
  const pendingCount = state.assessments.filter(
    (record) => record.status === "Pending" || record.status === "Processing",
  ).length;
  const stats = [
    {
      label: "Assessment records",
      value: overview.assessments,
      note: `Across ${overview.monitoredStudents} fictional students`,
      icon: FileStack,
      iconClass: "bg-slate-100 text-slate-700",
    },
    {
      label: "Published marks",
      value: overview.published,
      note: "Published in the sample academic history",
      icon: CheckCircle2,
      iconClass: "bg-teal-50 text-teal-700",
    },
    {
      label: "Pending marks",
      value: pendingCount,
      note: "Pending or still processing",
      icon: Clock3,
      iconClass: "bg-amber-50 text-amber-700",
    },
    {
      label: "Missing marks",
      value: overview.missing,
      note: "Participation confirmed; no mark received",
      icon: CircleAlert,
      iconClass: "bg-rose-50 text-rose-700",
    },
  ];

  return (
    <div>
      <PageHeading
        eyebrow="Workspace overview"
        title="Academic progress, clearly tracked"
        description={`A longitudinal view of assessment processing across ${institution.name}. MarkTrial complements existing systems; it does not replace them.`}
      >
        <Badge variant="outline" className="rounded-lg px-3 py-2 text-xs">
          DEMO MODE · Academic year {institution.academicYear}
        </Badge>
      </PageHeading>

      <section
        aria-label="MarkTrial's purpose"
        className="mb-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 sm:p-6"
      >
        <h2 className="text-base font-semibold text-[#142b4a]">
          Track every assessment through the student journey
        </h2>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
          MarkTrial follows assessment events across academic years, highlights
          missing or delayed marks early, and preserves a traceable processing
          history with tamper-evident verification evidence.
        </p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
          <span>Automatic event-driven tracking</span>
          <span>Longitudinal academic history</span>
          <span>Early missing-mark detection</span>
          <span>Verifiable processing evidence</span>
        </div>
      </section>

      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="rounded-2xl">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                      {stat.value.toLocaleString()}
                    </p>
                  </div>
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${stat.iconClass}`}>
                    <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-500">{stat.note}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent activity</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Latest event-processing activity from the shared demo state.
              </p>
            </div>
            <Badge variant="outline">Live demo state</Badge>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">No recent events</p>
                <p className="mt-1 text-xs text-slate-500">
                  Load the prepared scenario in the Simulation Centre to begin.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentActivity.map((item) => {
                  const student = students.find((person) => person.id === item.studentId);
                  const unit = academicUnits.find((academicUnit) => academicUnit.id === item.unitId);
                  return (
                    <div key={item.attemptId} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                      <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${activityTone(item)}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800">
                          {activityLabels[item.eventType] ?? item.eventType}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {student?.name ?? item.studentId} · {unit?.code ?? item.unitId} · Year {item.academicYear}
                        </p>
                      </div>
                      <time className="shrink-0 pt-0.5 text-xs text-slate-400">
                        {formatActivityTime(item.receivedAt)}
                      </time>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <PlugZap aria-hidden="true" size={18} />
              </span>
              <div>
                <CardTitle className="text-base">Integration status</CardTitle>
                <p className="mt-1 text-sm text-slate-500">Prototype environment</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <span className="size-2 rounded-full bg-amber-500" />
                No live university systems connected
              </div>
              <p className="mt-2 text-sm leading-5 text-amber-900/75">
                All source events are simulated. The verification layer uses a
                local SHA-256 hash-linked demonstration ledger.
              </p>
            </div>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-slate-600">University source</span>
                <span className="shrink-0 text-xs text-slate-400">Simulated</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-slate-600">Verification evidence</span>
                <span className="shrink-0 text-xs text-slate-400">Local demo ledger</span>
              </div>
            </div>
            <Link
              href="/integration-centre"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#1d4e80] hover:text-[#142b4a]"
            >
              Explore integration centre
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Assessment snapshot</CardTitle>
            <p className="mt-1 text-sm text-slate-500">
              Latest records across the six-student fictional sample dataset.
            </p>
          </div>
          <Link
            href="/institutional-dashboard"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1d4e80] hover:text-[#142b4a]"
          >
            View institutional dashboard <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium uppercase tracking-wide text-slate-400">
                  <th scope="col" className="pb-3 pr-4">Student</th>
                  <th scope="col" className="pb-3 pr-4">Assessment</th>
                  <th scope="col" className="pb-3 pr-4">Unit</th>
                  <th scope="col" className="pb-3 pr-4">Year</th>
                  <th scope="col" className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRecords.map(({ record, student }) => (
                  <tr key={record.id}>
                    <td className="py-3.5 pr-4 font-medium text-slate-800">{student.name}</td>
                    <td className="py-3.5 pr-4 text-slate-700">{record.title}</td>
                    <td className="py-3.5 pr-4 text-slate-600">{getUnitCode(record.unitId)}</td>
                    <td className="py-3.5 pr-4 text-slate-600">Year {record.academicYear}</td>
                    <td className="py-3.5"><StatusBadge status={record.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OverviewPage() {
  return (
    <Suspense fallback={<StudentRouteFallback label="workspace overview" />}>
      <OverviewPageContent />
    </Suspense>
  );
}

async function OverviewPageContent() {
  await connection();
  const state = await readTrackingState();
  return <OverviewContent state={state} />;
}
