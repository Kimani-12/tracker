import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";

import { PageHeading } from "@/components/page-heading";
import { NotificationFeed } from "@/components/student/notification-feed";
import { StudentRouteFallback } from "@/components/student/route-fallback";
import { getJourneyStudent } from "@/lib/student-journey";
import { readTrackingState } from "@/lib/tracking/demo-state-store";

export default function StudentNotificationsPage() {
  return (
    <Suspense fallback={<StudentRouteFallback label="notifications" />}>
      <StudentNotificationsContent />
    </Suspense>
  );
}

async function StudentNotificationsContent() {
  await connection();
  const state = await readTrackingState();
  const student = getJourneyStudent();
  if (!student) throw new Error("The fictional student profile is missing from demo data.");
  const notifications = state.notifications
    .filter((notification) => notification.studentId === student.id)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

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
        eyebrow="Student portal"
        title="Notifications"
        description="Sample updates for published marks, delayed results, missing records and assessment status changes."
      />
      <NotificationFeed notifications={notifications} state={state} />
      <p className="mt-4 text-xs leading-5 text-slate-400">
        Notifications are fictional examples, not messages from a university system.
      </p>
    </div>
  );
}
