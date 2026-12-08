import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  CircleAlert,
  Clock3,
  RefreshCw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDemoDate, getUnitCode, getUnitName } from "@/lib/academic";
import { getAssessmentRecord } from "@/lib/student-journey";
import type { StudentNotification } from "@/types/academic";
import type { TrackingState } from "@/types/academic";

const noticeStyles = {
  published: { icon: CheckCircle2, color: "bg-teal-50 text-teal-700", label: "Published" },
  delayed: { icon: Clock3, color: "bg-orange-50 text-orange-800", label: "Delayed" },
  missing: { icon: CircleAlert, color: "bg-rose-50 text-rose-700", label: "Missing" },
  "status-change": { icon: RefreshCw, color: "bg-blue-50 text-blue-700", label: "Status update" },
} as const;

export function NotificationFeed({
  notifications,
  compact = false,
  state,
}: {
  notifications: StudentNotification[];
  compact?: boolean;
  state: TrackingState;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bell aria-hidden="true" size={17} className="text-slate-500" />
            <CardTitle className="text-base">Notifications</CardTitle>
          </div>
          <p className="mt-1 text-sm text-slate-500">Fictional updates from the simulated source.</p>
        </div>
        {compact && <Badge variant="outline">{notifications.length} updates</Badge>}
      </CardHeader>
      <CardContent>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500">No sample notifications yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {notifications.map((notice) => {
              const style = noticeStyles[notice.type];
              const Icon = style.icon;
              const record = getAssessmentRecord(notice.assessmentId, state);
              const unitCode = record ? getUnitCode(record.unitId) : "Assessment";
              const unitName = record ? getUnitName(record.unitId) : "";

              return (
                <li key={notice.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${style.color}`}>
                    <Icon aria-hidden="true" size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-slate-800">{notice.title}</p>
                      <Badge variant={notice.type === "published" ? "published" : notice.type === "missing" ? "missing" : notice.type === "delayed" ? "delayed" : "info"}>
                        {style.label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{notice.detail}</p>
                    {record && (
                      <Link
                        href={`/student-portal/assessment/${record.id}`}
                        className="mt-2 inline-flex text-xs font-medium text-[#1d4e80] hover:text-[#142b4a]"
                      >
                        {unitCode} · {unitName} · Review record
                      </Link>
                    )}
                  </div>
                  <time className="shrink-0 pt-0.5 text-xs text-slate-400">
                    {formatDemoDate(notice.createdAt)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
