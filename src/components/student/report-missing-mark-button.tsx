"use client";

import { useState, useSyncExternalStore } from "react";

import type { DemoMissingMarkReport } from "@/types/academic";

const storageKey = "marktrial-demo-missing-mark-reports";
const storageEvent = "marktrial-demo-report-updated";
const storageReadError = "STORAGE_READ_ERROR";

function subscribeToReports(callback: () => void) {
  const listener = () => callback();
  window.addEventListener("storage", listener);
  window.addEventListener(storageEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(storageEvent, listener);
  };
}

function isDemoReport(value: unknown): value is DemoMissingMarkReport {
  return (
    typeof value === "object" &&
    value !== null &&
    "reference" in value &&
    typeof value.reference === "string" &&
    "assessmentId" in value &&
    typeof value.assessmentId === "string" &&
    "createdAt" in value &&
    typeof value.createdAt === "string"
  );
}

function readReports(): DemoMissingMarkReport[] {
  const stored = window.localStorage.getItem(storageKey);
  if (!stored) return [];

  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isDemoReport)) {
    throw new Error("Saved demo reports have an unexpected format.");
  }
  return parsed;
}

export function ReportMissingMarkButton({
  assessmentId,
}: {
  assessmentId: string;
}) {
  const [operationError, setOperationError] = useState<string | null>(null);
  const storedReference = useSyncExternalStore(
    subscribeToReports,
    () => {
      try {
        return (
          readReports().find((report) => report.assessmentId === assessmentId)
            ?.reference ?? null
        );
      } catch {
        return storageReadError;
      }
    },
    () => null,
  );
  const reference =
    storedReference && storedReference !== storageReadError
      ? storedReference
      : null;
  const error =
    operationError ??
    (storedReference === storageReadError
      ? "Could not read the saved demo report in this browser."
      : null);

  function reportMissingMark() {
    try {
      const existing = readReports().find(
        (report) => report.assessmentId === assessmentId,
      );
      if (existing) {
        window.dispatchEvent(new Event(storageEvent));
        return;
      }

      const reports = readReports();
      const report: DemoMissingMarkReport = {
        reference: `MT-DEMO-${Date.now().toString(36).toUpperCase()}`,
        assessmentId,
        createdAt: new Date().toISOString(),
      };
      window.localStorage.setItem(
        storageKey,
        JSON.stringify([...reports, report]),
      );
      setOperationError(null);
      window.dispatchEvent(new Event(storageEvent));
    } catch {
      setOperationError("Could not save this demo report. Check browser storage and try again.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={reportMissingMark}
        disabled={reference !== null}
        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#17385f] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#102944] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3577ad] disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {reference ? "Demo report created" : "Report This Missing Mark"}
      </button>
      {reference && (
        <p role="status" className="mt-2 text-sm text-teal-800">
          Local demo report reference: <span className="font-semibold">{reference}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-700">
          {error}
        </p>
      )}
      <p className="mt-2 text-xs text-slate-500">
        This creates a local demonstration report only; it is not sent to a university.
      </p>
    </div>
  );
}
