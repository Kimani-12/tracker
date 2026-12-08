import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LedgerVerificationRow } from "@/lib/verification/ledger-contract";

const eventLabels: Record<LedgerVerificationRow["eventType"], string> = {
  "assessment.created": "Assessment created",
  "participation.confirmed": "Participation confirmed",
  "marks.submitted": "Marks submitted",
  "department.received": "Department receipt confirmed",
  "marks.published": "Results published",
};

function badgeVariant(status: LedgerVerificationRow["status"]) {
  switch (status) {
    case "Verified":
      return "published";
    case "Pending verification":
      return "pending";
    case "Ledger unavailable":
      return "delayed";
    case "Verification failed":
    case "Integrity mismatch":
      return "missing";
  }
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function LedgerEvidenceList({
  rows,
}: {
  rows: LedgerVerificationRow[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Event verification evidence</CardTitle>
        <p className="text-sm leading-6 text-slate-500">
          MarkTrial processing, ledger recording and ledger verification are
          separate steps. Evidence does not prove that the original source event
          was true.
        </p>
      </CardHeader>
      <CardContent>
        {rows.length ? (
          <ol className="space-y-3">
            {rows.map((row) => (
              <li
                key={row.eventReference}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">
                      {eventLabels[row.eventType]}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(row.eventTimestamp)} UTC
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <Badge variant="info">Processed by MarkTrial</Badge>
                      <Badge
                        variant={
                          row.entryHash
                            ? "published"
                            : "outline"
                        }
                      >
                        {row.entryHash
                          ? "Recorded in ledger"
                          : "Not recorded in ledger"}
                      </Badge>
                    </div>
                  </div>
                  <Badge variant={badgeVariant(row.status)}>{row.status}</Badge>
                </div>
                <p className="mt-3 break-words text-xs leading-5 text-slate-500">
                  {row.message}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">
            No accepted assessment events have produced ledger evidence for this
            record yet.
          </p>
        )}
        <p className="mt-4 text-xs leading-5 text-slate-400">
          The active adapter is a local demonstration hash chain, not a deployed
          Hyperledger Fabric network.
        </p>
      </CardContent>
    </Card>
  );
}
