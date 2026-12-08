import { Badge } from "@/components/ui/badge";
import type { AssessmentStatus } from "@/types/academic";

const variants = {
  Published: "published",
  Processing: "processing",
  Pending: "pending",
  Delayed: "delayed",
  Missing: "missing",
} as const;

export function StatusBadge({ status }: { status: AssessmentStatus }) {
  return <Badge variant={variants[status]}>{status}</Badge>;
}
