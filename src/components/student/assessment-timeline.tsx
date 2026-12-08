import { Check, Circle, Clock3 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDemoDate } from "@/lib/academic";
import { getLastConfirmedStageLabel, getTimelineProgress } from "@/lib/student-journey";
import type {
  AssessmentWorkflow,
  LongitudinalAssessmentRecord,
} from "@/types/academic";

export function AssessmentTimeline({
  record,
  workflow,
}: {
  record: LongitudinalAssessmentRecord;
  workflow: AssessmentWorkflow;
}) {
  const stages = getTimelineProgress(record, workflow);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Assessment journey</CardTitle>
        <p className="mt-1 text-sm text-slate-500">
          Illustrative stages; universities can configure their own workflow.
        </p>
      </CardHeader>
      <CardContent>
        <div className="mb-5 rounded-xl border border-teal-100 bg-teal-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
            Last confirmed stage
          </p>
          <p className="mt-1 text-sm font-semibold text-teal-950">
            {getLastConfirmedStageLabel(record)}
          </p>
          <p className="mt-1 text-xs text-teal-800/80">
            Confirmed {formatDemoDate(record.lastConfirmedAt)} in the simulated source
          </p>
        </div>

        <ol className="space-y-0">
          {stages.map((stage, index) => {
            const isLast = index === stages.length - 1;
            const Icon =
              stage.status === "confirmed"
                ? Check
                : stage.status === "outstanding"
                  ? Clock3
                  : Circle;

            return (
              <li key={stage.id} className="relative flex gap-3 pb-5 last:pb-0">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-px ${
                      stage.status === "confirmed" ? "bg-teal-200" : "bg-slate-200"
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full ${
                    stage.status === "confirmed"
                      ? "bg-teal-100 text-teal-700"
                      : stage.status === "outstanding"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-400"
                  }`}
                >
                  <Icon aria-hidden="true" size={14} strokeWidth={2.2} />
                </span>
                <div className="flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-medium text-slate-800">{stage.label}</h3>
                    <span
                      className={`text-xs font-medium ${
                        stage.status === "confirmed"
                          ? "text-teal-700"
                          : stage.status === "outstanding"
                            ? "text-amber-800"
                            : "text-slate-400"
                      }`}
                    >
                      {stage.status === "confirmed"
                        ? "Confirmed"
                        : stage.status === "outstanding"
                          ? "Outstanding"
                          : "Unconfirmed"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{stage.description}</p>
                  {stage.id === record.lastConfirmedStageId && (
                    <p className="mt-1 text-xs text-slate-400">
                      Last confirmed · {formatDemoDate(record.lastConfirmedAt)}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
