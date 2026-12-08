"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Fingerprint,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  LedgerVerificationReport,
  LedgerVerificationRow,
} from "@/lib/verification/ledger-contract";

function isVerificationReport(value: unknown): value is LedgerVerificationReport {
  if (!value || typeof value !== "object") return false;
  const report = value as Record<string, unknown>;
  return (
    !!report.adapter &&
    typeof report.adapter === "object" &&
    typeof report.totalEntries === "number" &&
    typeof report.verifiedEntries === "number" &&
    typeof report.pendingEntries === "number" &&
    typeof report.failedEntries === "number" &&
    Array.isArray(report.rows)
  );
}

function statusVariant(status: LedgerVerificationRow["status"]) {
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

function formatDateTime(value?: string) {
  if (!value) return "Not yet recorded";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "blue" | "teal" | "amber" | "rose";
}) {
  const tones = {
    blue: "text-blue-700",
    teal: "text-teal-700",
    amber: "text-amber-700",
    rose: "text-rose-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs leading-5 text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

export function VerificationCentre({
  initialReport,
  initialEventReference,
}: {
  initialReport: LedgerVerificationReport;
  initialEventReference?: string;
}) {
  const [report, setReport] = useState(initialReport);
  const [selectedReference, setSelectedReference] = useState(
    initialEventReference ?? initialReport.rows[0]?.eventReference ?? "",
  );
  const [busyAction, setBusyAction] = useState<"retry" | "integrity" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [demoResult, setDemoResult] = useState<string | null>(null);

  const selected = useMemo(
    () =>
      report.rows.find((row) => row.eventReference === selectedReference) ??
      report.rows[0],
    [report.rows, selectedReference],
  );

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/verification/state", {
          cache: "no-store",
        });
        const body: unknown = await response.json();
        if (!response.ok || !isVerificationReport(body)) {
          throw new Error("Unable to refresh ledger verification state.");
        }
        if (active) {
          setReport(body);
          setError(null);
        }
      } catch {
        if (active) setError("Live verification refresh failed; showing the last loaded state.");
      }
    }

    const intervalId = window.setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  async function postAction(
    endpoint: string,
    action: "retry" | "integrity",
    eventReference?: string,
  ) {
    setBusyAction(action);
    setError(null);
    setDemoResult(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          eventReference ? { eventReference } : {},
        ),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message =
          body && typeof body === "object" && "error" in body
            ? body.error
            : "The requested verification action failed.";
        throw new Error(
          typeof message === "string" ? message : "The requested verification action failed.",
        );
      }

      if (action === "retry") {
        if (!isVerificationReport(body)) {
          throw new Error("The verification service returned an invalid report.");
        }
        setReport(body);
        setDemoResult("Retry complete. Statuses below reflect the latest server-side verification.");
      } else if (body && typeof body === "object") {
        const detected = "detected" in body && body.detected === true;
        const unchanged =
          "workingLedgerUnchanged" in body &&
          body.workingLedgerUnchanged === true;
        setDemoResult(
          detected && unchanged
            ? "Tampering detected in the disposable copy. The working ledger remains unchanged."
            : "The integrity demonstration returned an unexpected result.",
        );
      }
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "The requested verification action failed.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  const latest = report.latestRecordedEvent;
  const hasRetryableSubmission = report.rows.some(
    (row) =>
      row.submissionStatus === "pending" ||
      row.submissionStatus === "failed",
  );

  return (
    <div>
      <PageHeading
        eyebrow="Verification centre · Demonstration"
        title="Tamper-evident event history"
        description="Important accepted tracking events receive privacy-minimized SHA-256 evidence. Verification checks whether the saved history still matches those events."
      >
        <Badge variant={report.adapter.available ? "published" : "delayed"}>
          <Database aria-hidden="true" size={14} />
          {report.adapter.available ? "Local demo ledger available" : "Ledger unavailable"}
        </Badge>
      </PageHeading>

      <div className="mb-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
        <div className="flex gap-3">
          <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-blue-700" size={20} />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Demonstration only — no Fabric network is configured
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              This single-instance local hash chain is not a distributed blockchain.
              It can reveal changes to recorded history, but does not prove that the
              original event or source information was true. The event hash covers
              references, event type and timestamp only; marks and source payloads
              are deliberately excluded.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      {demoResult && (
        <p role="status" className="mb-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          {demoResult}
        </p>
      )}

      <section aria-label="Ledger verification summary" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Ledger entries" value={report.totalEntries} tone="blue" />
        <Metric label="Verified" value={report.verifiedEntries} tone="teal" />
        <Metric label="Pending / unavailable" value={report.pendingEntries} tone="amber" />
        <Metric label="Failed / mismatched" value={report.failedEntries} tone="rose" />
      </section>

      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ledger adapter status</CardTitle>
            <p className="text-sm leading-6 text-slate-500">
              {report.adapter.description}
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Active adapter</p>
              <p className="mt-1 text-sm font-medium text-slate-800">{report.adapter.adapterName}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Latest recorded event</p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {latest ? `${latest.eventType} · ${formatDateTime(latest.eventTimestamp)}` : "No recorded events"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Safe actions</CardTitle>
            <p className="text-sm leading-6 text-slate-500">
              Tracking remains available if the ledger cannot be reached.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busyAction !== null || !hasRetryableSubmission}
              onClick={() => void postAction("/api/verification/retry", "retry")}
            >
              <RefreshCw aria-hidden="true" />
              Retry pending submissions
            </Button>
            <p className="text-xs leading-5 text-slate-500">
              Retries use the original accepted event reference and are idempotent.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="text-base">Chronological evidence history</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Rejected and duplicate attempts are not added as successful ledger entries.
              </p>
            </div>
            <Badge variant="outline">{report.rows.length} accepted / ledger records</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div>
              <label htmlFor="verification-event" className="text-xs font-medium text-slate-600">
                Select an event
              </label>
              <select
                id="verification-event"
                value={selected?.eventReference ?? ""}
                onChange={(event) => {
                  setSelectedReference(event.target.value);
                  setDemoResult(null);
                }}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              >
                {!report.rows.length && <option value="">No accepted events yet</option>}
                {report.rows.map((row) => (
                  <option key={`${row.eventReference}-${row.status}`} value={row.eventReference}>
                    {row.eventType} · {row.eventReference.slice(0, 12)} · {row.status}
                  </option>
                ))}
              </select>

              {selected ? (
                <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{selected.eventType}</h3>
                    <Badge variant={statusVariant(selected.status)}>{selected.status}</Badge>
                  </div>
                  <p className="text-xs leading-5 text-slate-500">{selected.message}</p>
                  <Detail label="Event reference" value={selected.eventReference} />
                  <Detail label="Pseudonymous assessment reference" value={selected.assessmentReference} />
                  <Detail label="Event timestamp" value={formatDateTime(selected.eventTimestamp)} />
                  <Detail label="MarkTrial processing" value={selected.processingStatus} />
                  <Detail
                    label="Ledger submission"
                    value={selected.submissionStatus ?? "Not submitted"}
                  />
                  <Detail label="Event hash" value={selected.eventHash ?? "Not recorded"} />
                  <Detail
                    label="Previous entry hash"
                    value={
                      selected.entryHash
                        ? selected.previousEntryHash ?? "Genesis (first entry)"
                        : "Not recorded"
                    }
                  />
                  <Detail label="Current entry hash" value={selected.entryHash ?? "Not recorded"} />
                  <Detail
                    label="Transaction reference"
                    value={selected.transactionReference ?? "Not available"}
                  />
                  <div className="border-t border-slate-100 pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        busyAction !== null ||
                        !selected.entryHash ||
                        selected.processingStatus !== "Processed"
                      }
                      onClick={() =>
                        void postAction(
                          "/api/verification/integrity-demo",
                          "integrity",
                          selected.eventReference,
                        )
                      }
                    >
                      <Fingerprint aria-hidden="true" />
                      Run disposable tamper test
                    </Button>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Alters only a temporary copy; the working ledger is never changed.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-6 text-center">
                  <Fingerprint aria-hidden="true" className="mx-auto text-slate-300" size={24} />
                  <p className="mt-2 text-sm font-medium text-slate-700">No eligible event history</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Process a simulated assessment event to create demonstration evidence.
                  </p>
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800">Recent ledger history</h3>
              {report.rows.length ? (
                <ol className="space-y-2">
                  {report.rows.map((row) => (
                    <li key={`history-${row.eventReference}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedReference(row.eventReference)}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          selected?.eventReference === row.eventReference
                            ? "border-blue-300 bg-blue-50/60"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-800">
                              {row.eventType}
                            </span>
                            <span className="mt-1 block text-xs text-slate-500">
                              {row.eventReference.slice(0, 16)} · {formatDateTime(row.eventTimestamp)}
                            </span>
                          </span>
                          <Badge variant={statusVariant(row.status)}>{row.status}</Badge>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">
                  No event evidence has been recorded.
                </p>
              )}
              {report.failedEntries > 0 && (
                <p className="mt-3 flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-800">
                  <AlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
                  A failed submission or integrity mismatch is visible here; it is not shown as verified.
                </p>
              )}
              {report.verifiedEntries > 0 && (
                <p className="mt-3 flex gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs leading-5 text-teal-800">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
                  Verified means the current event metadata and hash links match the saved accepted event.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 break-all font-mono text-xs leading-5 text-slate-700">{value}</p>
    </div>
  );
}
