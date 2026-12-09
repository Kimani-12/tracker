"use client";

import Link from "next/link";
import {
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FlaskConical,
  LoaderCircle,
  RotateCcw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  academicUnits,
  students,
} from "@/data/demo-data";
import { demoStudentId } from "@/data/student-journey";
import { getStatusCounts } from "@/lib/student-journey";
import type {
  AcademicYear,
  EventProcessingLogEntry,
  TrackingEventDraft,
  TrackingState,
} from "@/types/academic";

const years: AcademicYear[] = [1, 2, 3, 4];
const presenterAssessment = {
  id: "demo-presenter-avery-y3-cs301",
  studentId: demoStudentId,
  academicYear: 3 as const,
  unitId: "unit-cs301",
  title: "Demonstration CAT · Database Systems",
};

const eventLabels: Record<string, string> = {
  "assessment.created": "Assessment created",
  "participation.confirmed": "Participation confirmed",
  "marks.submitted": "Marks submitted",
  "department.received": "Department receipt confirmed",
  "marks.published": "Mark published",
  "tracking.deadline-simulated": "Demo deadline advanced",
  "tracking.missing-detected": "Missing mark detected",
  "tracking.delay-detected": "Processing delay detected",
};

function reference(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function isProcessingLogEntry(
  value: unknown,
): value is EventProcessingLogEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.eventId === "string" &&
    typeof entry.attemptId === "string" &&
    (entry.outcome === "processed" ||
      entry.outcome === "rejected" ||
      entry.outcome === "duplicate" ||
      entry.outcome === "failed") &&
    typeof entry.message === "string"
  );
}

function isTrackingState(value: unknown): value is TrackingState {
  if (!value || typeof value !== "object") return false;
  const state = value as Record<string, unknown>;
  return (
    state.version === 1 &&
    typeof state.demoClock === "string" &&
    Array.isArray(state.assessments) &&
    Array.isArray(state.registrations) &&
    Array.isArray(state.acceptedEvents) &&
    Array.isArray(state.processingLog) &&
    Array.isArray(state.notifications) &&
    Array.isArray(state.ledgerEntries) &&
    Array.isArray(state.ledgerSubmissions)
  );
}

function formatClock(dateTime: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(dateTime));
}

export function SimulationControlCentre() {
  const [state, setState] = useState<TrackingState | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState(demoStudentId);
  const [selectedYear, setSelectedYear] = useState<AcademicYear>(3);
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<EventProcessingLogEntry | null>(null);
  const [presenterMark, setPresenterMark] = useState("78");

  useEffect(() => {
    let active = true;
    async function loadState() {
      try {
        const response = await fetch("/api/tracking/state", { cache: "no-store" });
        const body: unknown = await response.json();
        if (!response.ok || !isTrackingState(body)) {
          throw new Error("Unable to load persisted simulation state.");
        }
        if (active) setState(body);
      } catch {
        if (active) setError("Could not load the saved simulation. Refresh to retry.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadState();
    return () => {
      active = false;
    };
  }, []);

  const registrations = useMemo(
    () =>
      state?.registrations.filter(
        (registration) =>
          registration.studentId === selectedStudentId &&
          registration.academicYear === selectedYear,
      ) ?? [],
    [selectedStudentId, selectedYear, state],
  );
  const units = useMemo(
    () =>
      registrations.flatMap((registration) => {
        const unit = academicUnits.find((item) => item.id === registration.unitId);
        return unit ? [{ ...registration, unit }] : [];
      }),
    [registrations],
  );
  const assessments = useMemo(
    () =>
      state?.assessments.filter(
        (record) => record.studentId === selectedStudentId,
      ) ?? [],
    [selectedStudentId, state],
  );
  const selectedAssessment = assessments.find(
    (assessment) => assessment.id === selectedAssessmentId,
  );
  const activeUnitId = units.some((unit) => unit.unitId === selectedUnitId)
    ? selectedUnitId
    : units[0]?.unitId ?? "";
  const selectedUnit = units.find((item) => item.unitId === activeUnitId);
  const activeAssessmentId = assessments.some(
    (assessment) => assessment.id === selectedAssessmentId,
  )
    ? selectedAssessmentId
    : "";
  const availableStudents = state
    ? students.filter((student) =>
        state.registrations.some(
          (registration) => registration.studentId === student.id,
        ),
      )
    : [];
  const selectedEvents =
    state?.acceptedEvents.filter(
      (event) => event.assessmentId === selectedAssessmentId,
    ) ?? [];
  const hasEvent = (type: string) =>
    selectedEvents.some((event) => event.type === type);

  async function submitDraft(draft: TrackingEventDraft) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/tracking/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        if (
          body &&
          typeof body === "object" &&
          "state" in body &&
          isTrackingState(body.state) &&
          "result" in body &&
          isProcessingLogEntry(body.result)
        ) {
          setState(body.state);
          setFeedback(body.result);
        }
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Simulation event request failed.";
        throw new Error(message);
      }
      if (
        !body ||
        typeof body !== "object" ||
        !("state" in body) ||
        !isTrackingState(body.state) ||
        !("result" in body) ||
        !isProcessingLogEntry(body.result)
      ) {
        throw new Error("Simulation service returned an unexpected response.");
      }
      setState(body.state);
      setFeedback(body.result);
      return body.result;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Simulation event failed.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  function createDraft(
    draft: TrackingEventDraft,
  ): TrackingEventDraft {
    return { ...draft, studentId: selectedStudentId };
  }

  async function generateAssessment() {
    if (!state || !selectedUnit) return;
    const recordsForUnit = state.assessments.filter(
      (record) =>
        record.studentId === selectedStudentId &&
        record.unitId === selectedUnit.unitId,
    );
    const assessmentId = `sim-${selectedStudentId.toLowerCase()}-${selectedYear}-${crypto.randomUUID().slice(0, 8)}`;
    const date = state.demoClock.slice(0, 10);
    const result = await submitDraft(
      createDraft({
        type: "assessment.created",
        studentId: selectedStudentId,
        academicYear: selectedYear,
        unitId: selectedUnit.unitId,
        assessmentId,
        payload: {
          title: `Demo assessment ${recordsForUnit.length + 1}`,
          kind: "CAT",
          assessmentDate: date,
        },
      }),
    );
    if (result?.outcome === "processed") {
      setSelectedAssessmentId(assessmentId);
      setFeedback(result);
    }
  }

  async function runDeadlineScenario(scenario: "missing" | "delay") {
    if (!selectedAssessment) return;
    if (scenario === "missing" && !hasEvent("participation.confirmed")) {
      const participationResult = await submitDraft(
        createDraft({
          type: "participation.confirmed",
          studentId: selectedStudentId,
          academicYear: selectedAssessment.academicYear,
          unitId: selectedAssessment.unitId,
          assessmentId: selectedAssessment.id,
          payload: { participationReference: reference("PARTICIPATION") },
        }),
      );
      if (!participationResult || participationResult.outcome !== "processed") return;
    }

    await submitDraft(
      createDraft({
        type: "tracking.deadline-simulated",
        studentId: selectedStudentId,
        academicYear: selectedAssessment.academicYear,
        unitId: selectedAssessment.unitId,
        assessmentId: selectedAssessment.id,
        payload: { days: 30, scenario },
      }),
    );
  }

  async function replayLastEvent() {
    const lastEvent = state?.acceptedEvents.at(-1);
    if (!lastEvent) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/tracking/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replayEventId: lastEvent.eventId }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error("Could not replay the selected event.");
      if (!body || typeof body !== "object" || !("state" in body) || !isTrackingState(body.state) || !("result" in body) || !isProcessingLogEntry(body.result)) {
        throw new Error("Simulation service returned an unexpected replay response.");
      }
      setState(body.state);
      setFeedback(body.result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Duplicate check failed.");
    } finally {
      setBusy(false);
    }
  }

  async function resetSimulation() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/tracking/reset", { method: "POST" });
      const body: unknown = await response.json();
      if (!response.ok || !isTrackingState(body)) {
        throw new Error("Could not reset the simulation state.");
      }
      setState(body);
      setSelectedAssessmentId("");
      setSelectedStudentId(demoStudentId);
      setSelectedYear(3);
      setSelectedUnitId("unit-cs301");
      setPresenterMark("78");
      setFeedback(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Reset failed.");
    } finally {
      setBusy(false);
    }
  }

  async function loadPreparedScenario() {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const response = await fetch("/api/tracking/reset", { method: "POST" });
      const body: unknown = await response.json();
      if (!response.ok || !isTrackingState(body)) {
        throw new Error("Could not reset the demo before loading the scenario.");
      }
      setState(body);
      setSelectedStudentId(demoStudentId);
      setSelectedYear(3);
      setSelectedUnitId(presenterAssessment.unitId);
      setSelectedAssessmentId("");
      setPresenterMark("78");

      const result = await submitDraft({
        type: "assessment.created",
        studentId: presenterAssessment.studentId,
        academicYear: presenterAssessment.academicYear,
        unitId: presenterAssessment.unitId,
        assessmentId: presenterAssessment.id,
        payload: {
          title: presenterAssessment.title,
          kind: "CAT",
          assessmentDate: body.demoClock.slice(0, 10),
        },
      });
      if (result?.outcome === "processed") {
        setSelectedAssessmentId(presenterAssessment.id);
      }
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not load the prepared scenario.",
      );
    } finally {
      setBusy(false);
    }
  }

  const presenterEvents =
    state?.acceptedEvents.filter(
      (event) => event.assessmentId === presenterAssessment.id,
    ) ?? [];
  const hasPresenterEvent = (type: string) =>
    presenterEvents.some((event) => event.type === type);
  const presenterRecord = state?.assessments.find(
    (record) => record.id === presenterAssessment.id,
  );
  const presenterMarkValue = Number(presenterMark);
  const presenterMarkIsValid =
    presenterMark.trim() !== "" &&
    Number.isFinite(presenterMarkValue) &&
    presenterMarkValue >= 0 &&
    presenterMarkValue <= 100;
  const presenterMarkIsPublished = presenterRecord?.status === "Published";
  const presenterMarkDisplay = presenterMarkIsPublished
    ? String(presenterRecord?.mark ?? presenterMark)
    : presenterMark;
  const presenterReady = hasPresenterEvent("assessment.created");
  const clockAdvanced = hasPresenterEvent("tracking.deadline-simulated");
  const canAdvancePresenterClock =
    hasPresenterEvent("participation.confirmed") &&
    !clockAdvanced &&
    !hasPresenterEvent("marks.submitted");
  const canTriggerPresenterEvent =
    presenterReady &&
    (!hasPresenterEvent("participation.confirmed") ||
      clockAdvanced ||
      hasPresenterEvent("marks.submitted")) &&
    !hasPresenterEvent("marks.published");
  const nextPresenterEvent = !hasPresenterEvent("participation.confirmed")
    ? "participation.confirmed"
    : !hasPresenterEvent("marks.submitted") && clockAdvanced
      ? "marks.submitted"
      : !hasPresenterEvent("marks.submitted")
      ? null
      : !hasPresenterEvent("department.received")
        ? "department.received"
        : !hasPresenterEvent("marks.published")
          ? "marks.published"
          : null;
  const publicationEvent = presenterEvents.find(
    (event) => event.type === "marks.published",
  );
  const presenterEventIds = new Set(presenterEvents.map((event) => event.eventId));
  const presenterSubmissions =
    state?.ledgerSubmissions.filter((submission) =>
      presenterEventIds.has(submission.eventReference),
    ) ?? [];
  const presenterLedgerCounts = {
    recorded: presenterSubmissions.filter((submission) => submission.status === "recorded").length,
    pending: presenterSubmissions.filter((submission) => submission.status === "pending").length,
    failed: presenterSubmissions.filter((submission) => submission.status === "failed").length,
  };
  const latestPresenterLog = state?.processingLog
    .filter((entry) => entry.assessmentId === presenterAssessment.id)
    .at(-1);

  async function triggerNextPresenterEvent() {
    if (!nextPresenterEvent) return;
    if (
      (nextPresenterEvent === "marks.submitted" ||
        nextPresenterEvent === "marks.published") &&
      !presenterMarkIsValid
    ) {
      return;
    }
    let draft: TrackingEventDraft;
    switch (nextPresenterEvent) {
      case "participation.confirmed":
        draft = {
          type: "participation.confirmed",
          studentId: presenterAssessment.studentId,
          academicYear: presenterAssessment.academicYear,
          unitId: presenterAssessment.unitId,
          assessmentId: presenterAssessment.id,
          payload: { participationReference: reference("PARTICIPATION") },
        };
        break;
      case "marks.submitted":
        draft = {
          type: "marks.submitted",
          studentId: presenterAssessment.studentId,
          academicYear: presenterAssessment.academicYear,
          unitId: presenterAssessment.unitId,
          assessmentId: presenterAssessment.id,
          payload: { submissionReference: reference("SUBMISSION") },
        };
        break;
      case "department.received":
        draft = {
          type: "department.received",
          studentId: presenterAssessment.studentId,
          academicYear: presenterAssessment.academicYear,
          unitId: presenterAssessment.unitId,
          assessmentId: presenterAssessment.id,
          payload: { receiptReference: reference("RECEIPT") },
        };
        break;
      case "marks.published":
        draft = {
          type: "marks.published",
          studentId: presenterAssessment.studentId,
          academicYear: presenterAssessment.academicYear,
          unitId: presenterAssessment.unitId,
          assessmentId: presenterAssessment.id,
          payload: { mark: presenterMarkValue },
        };
        break;
    }
    const result = await submitDraft(draft);
    if (result?.outcome === "processed") {
      setSelectedAssessmentId(presenterAssessment.id);
    }
  }

  async function advancePresenterClock() {
    if (!canAdvancePresenterClock) return;
    await submitDraft({
      type: "tracking.deadline-simulated",
      studentId: presenterAssessment.studentId,
      academicYear: presenterAssessment.academicYear,
      unitId: presenterAssessment.unitId,
      assessmentId: presenterAssessment.id,
      payload: { days: 30, scenario: "missing" },
    });
  }

  const summary = state
    ? getStatusCounts(
        state.assessments.filter((record) => record.studentId === selectedStudentId),
        state.registrations.filter(
          (registration) => registration.studentId === selectedStudentId,
        ),
      )
    : null;
  const logs = state?.processingLog.slice(-12).reverse() ?? [];
  const canCreate = Boolean(selectedUnit);
  const canParticipate =
    Boolean(selectedAssessment?.origin === "simulation") &&
    !hasEvent("participation.confirmed");
  const canSubmit =
    Boolean(selectedAssessment?.origin === "simulation") &&
    hasEvent("participation.confirmed") &&
    !hasEvent("marks.submitted");
  const canReceive =
    Boolean(selectedAssessment?.origin === "simulation") &&
    hasEvent("marks.submitted") &&
    !hasEvent("department.received");
  const canPublish =
    Boolean(selectedAssessment?.origin === "simulation") &&
    hasEvent("department.received") &&
    !hasEvent("marks.published");
  const canSimulateMissing =
    Boolean(selectedAssessment?.origin === "simulation") &&
    !hasEvent("marks.submitted");
  const canSimulateDelay =
    Boolean(selectedAssessment?.origin === "simulation") &&
    hasEvent("marks.submitted") &&
    !hasEvent("marks.published");

  if (loading) {
    return (
      <div role="status" className="flex items-center gap-2 text-sm text-slate-500">
        <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
        Loading saved simulation…
      </div>
    );
  }

  if (!state || !summary) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error ?? "The simulation state is unavailable."}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-blue-200 bg-blue-50/60">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700">
              <FlaskConical aria-hidden="true" size={18} />
            </span>
            <div>
              <p className="text-sm font-semibold text-blue-950">SIMULATION MODE · No university connected</p>
              <p className="mt-1 text-xs leading-5 text-blue-900/75">
                Events are generated by a fictional connector and saved to this application&apos;s local demo state.
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-lg bg-white px-3 py-2 text-xs text-slate-600">
            Demo clock · <span className="font-semibold">{formatClock(state.demoClock)} UTC</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-teal-100">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="text-base">Presenter scenario</CardTitle>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                Follow one fictional Year 3 assessment from source confirmation,
                through an overdue missing mark, to publication. Each step uses
                the event processor and persisted demo clock.
              </p>
            </div>
            <Badge variant="outline">No live university data</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={resetSimulation}
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw aria-hidden="true" size={15} />
              Reset demonstration
            </button>
            <button
              type="button"
              onClick={loadPreparedScenario}
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#17385f] px-3 py-2 text-sm font-medium text-white hover:bg-[#102944] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" size={15} />
              ) : (
                <FlaskConical aria-hidden="true" size={15} />
              )}
              Load prepared scenario
            </button>
            <button
              type="button"
              onClick={triggerNextPresenterEvent}
              disabled={
                busy ||
                !canTriggerPresenterEvent ||
                ((nextPresenterEvent === "marks.submitted" ||
                  nextPresenterEvent === "marks.published") &&
                  !presenterMarkIsValid)
              }
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowRight aria-hidden="true" size={15} />
              {nextPresenterEvent === "participation.confirmed"
                ? "Confirm student participation"
                : nextPresenterEvent === "marks.submitted"
                  ? `Submit entered mark · ${presenterMark}%`
                  : nextPresenterEvent === "department.received"
                    ? "Confirm department received marks"
                    : nextPresenterEvent === "marks.published"
                      ? `Publish result · ${presenterMark}%`
                      : canAdvancePresenterClock
                        ? "Use “Advance demo clock” next"
                        : "Scenario complete"}
            </button>
            <button
              type="button"
              onClick={advancePresenterClock}
              disabled={busy || !canAdvancePresenterClock}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Clock3 aria-hidden="true" size={15} />
              Advance demo clock · 30 days
            </button>
          </div>

          {presenterReady && presenterRecord ? (
            <>
              <div className="grid gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3 sm:grid-cols-[minmax(180px,0.35fr)_1fr] sm:items-center">
                <label className="block text-xs font-medium text-slate-700">
                  Fictional mark to enter
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={presenterMarkDisplay}
                      disabled={busy || presenterMarkIsPublished}
                      onChange={(event) => setPresenterMark(event.target.value)}
                      aria-describedby="presenter-mark-help"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                    />
                    <span className="text-sm text-slate-500">/ 100</span>
                  </div>
                </label>
                <p id="presenter-mark-help" className="text-xs leading-5 text-slate-600">
                  {presenterMarkIsPublished
                    ? `Published to the student record: ${presenterMarkDisplay}%.`
                    : hasPresenterEvent("marks.submitted")
                      ? `Entered score: ${presenterMarkDisplay}%. The record is Processing; the student cannot see this score until you publish the result.`
                      : "Enter a demo score to follow through the steps. It stays in this browser and is only saved to shared tracking when you publish the result."}
                  {!presenterMarkIsValid && !presenterMarkIsPublished
                    ? " Enter a score from 0 to 100 to continue."
                    : ""}
                </p>
              </div>
              <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["Assessment scheduled", hasPresenterEvent("assessment.created")],
                  ["Student participation confirmed", hasPresenterEvent("participation.confirmed")],
                  ["Deadline passed · missing mark flagged", clockAdvanced && presenterRecord.status === "Missing"],
                  ["Mark submitted for processing", hasPresenterEvent("marks.submitted")],
                  ["Department received the marks", hasPresenterEvent("department.received")],
                  ["Result published to student", hasPresenterEvent("marks.published")],
                ].map(([label, complete]) => (
                  <li
                    key={String(label)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                      complete
                        ? "border-teal-100 bg-teal-50/70 text-teal-900"
                        : "border-slate-100 bg-slate-50 text-slate-500"
                    }`}
                  >
                    <CheckCircle2
                      aria-hidden="true"
                      size={15}
                      className={complete ? "text-teal-600" : "text-slate-300"}
                    />
                    {label}
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-600">
                  MarkTrial tracking: <strong>{presenterRecord.status}</strong>
                </span>
                <span className="text-slate-600">
                  Ledger evidence: <strong>{presenterLedgerCounts.recorded} recorded</strong>
                  {presenterLedgerCounts.pending > 0 && ` · ${presenterLedgerCounts.pending} pending`}
                  {presenterLedgerCounts.failed > 0 && ` · ${presenterLedgerCounts.failed} failed`}
                </span>
              </div>
              {latestPresenterLog && (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
                  Latest event · {latestPresenterLog.outcome}: {latestPresenterLog.message}
                </p>
              )}
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-[#1d4e80]">
                <Link
                  href={`/student-portal/assessment/${presenterAssessment.id}`}
                  className="inline-flex items-center gap-1 hover:text-[#142b4a]"
                >
                  Open affected student record <ArrowRight aria-hidden="true" size={14} />
                </Link>
                <Link
                  href={`/institutional-dashboard?assessmentId=${presenterAssessment.id}`}
                  className="inline-flex items-center gap-1 hover:text-[#142b4a]"
                >
                  Open institutional record <ArrowRight aria-hidden="true" size={14} />
                </Link>
                {publicationEvent && (
                  <Link
                    href={`/verification-centre?eventReference=${encodeURIComponent(publicationEvent.eventId)}`}
                    className="inline-flex items-center gap-1 hover:text-[#142b4a]"
                  >
                    Inspect publication evidence <ArrowRight aria-hidden="true" size={14} />
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs leading-5 text-slate-500">
              Load the scenario to create its assessment through MarkTrial&apos;s
              event API. Loading also resets prior simulation events and the demo clock.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Assessments tracked" value={summary.expected} tone="slate" />
        <SummaryCard label="Published" value={summary.published} tone="teal" />
        <SummaryCard label="Processing / pending" value={summary.processing + summary.pending} tone="amber" />
        <SummaryCard label="Delayed / missing" value={summary.delayed} tone="rose" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Event control</CardTitle>
            <p className="mt-1 text-sm leading-5 text-slate-500">
              Select a fictional student and assessment. Every action is sent to the event processor.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-600">
                Student
                <select
                  value={selectedStudentId}
                  onChange={(event) => setSelectedStudentId(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  {availableStudents.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} · {student.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Academic year
                <select
                  value={selectedYear}
                  onChange={(event) => setSelectedYear(Number(event.target.value) as AcademicYear)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>Year {year}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Registered unit
                <select
                  value={activeUnitId}
                  onChange={(event) => setSelectedUnitId(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.unitId}>
                      {unit.unit.code} · {unit.unit.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Assessment record
                <select
                  value={activeAssessmentId}
                  onChange={(event) => setSelectedAssessmentId(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Select an assessment</option>
                  {assessments.map((record) => (
                    <option key={record.id} value={record.id}>
                      Y{record.academicYear} · {record.title} · {record.status}
                      {record.origin === "simulation" ? " · Demo" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {selectedAssessment && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <Badge variant={selectedAssessment.origin === "simulation" ? "info" : "outline"}>
                  {selectedAssessment.origin === "simulation" ? "Generated simulation record" : "Read-only fixture record"}
                </Badge>
                <span className="font-medium text-slate-700">{selectedAssessment.title}</span>
                <Badge variant={selectedAssessment.status === "Published" ? "published" : selectedAssessment.status === "Missing" ? "missing" : selectedAssessment.status === "Delayed" ? "delayed" : selectedAssessment.status === "Processing" ? "processing" : "pending"}>
                  {selectedAssessment.status}
                </Badge>
              </div>
            )}

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Assessment source event</p>
                <button
                  type="button"
                  disabled={busy || !canCreate}
                  onClick={generateAssessment}
                  className="min-h-10 rounded-xl bg-[#17385f] px-4 py-2 text-sm font-medium text-white hover:bg-[#102944] disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  Generate assessment
                </button>
                <p className="mt-1.5 text-xs text-slate-400">
                  Simulates an assessment being created in a unit already present in university records.
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Assessment lifecycle</p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton disabled={busy || !canParticipate} onClick={() => selectedAssessment && void submitDraft(createDraft({ type: "participation.confirmed", studentId: selectedStudentId, academicYear: selectedAssessment.academicYear, unitId: selectedAssessment.unitId, assessmentId: selectedAssessment.id, payload: { participationReference: reference("PARTICIPATION") } }))}>
                    <CheckCircle2 size={15} /> Confirm participation
                  </ActionButton>
                  <ActionButton disabled={busy || !canSubmit} onClick={() => selectedAssessment && void submitDraft(createDraft({ type: "marks.submitted", studentId: selectedStudentId, academicYear: selectedAssessment.academicYear, unitId: selectedAssessment.unitId, assessmentId: selectedAssessment.id, payload: { submissionReference: reference("SUBMISSION") } }))}>
                    <Send size={15} /> Submit marks
                  </ActionButton>
                  <ActionButton disabled={busy || !canReceive} onClick={() => selectedAssessment && void submitDraft(createDraft({ type: "department.received", studentId: selectedStudentId, academicYear: selectedAssessment.academicYear, unitId: selectedAssessment.unitId, assessmentId: selectedAssessment.id, payload: { receiptReference: reference("RECEIPT") } }))}>
                    <ShieldCheck size={15} /> Confirm department receipt
                  </ActionButton>
                  <ActionButton disabled={busy || !canPublish} onClick={() => selectedAssessment && void submitDraft(createDraft({ type: "marks.published", studentId: selectedStudentId, academicYear: selectedAssessment.academicYear, unitId: selectedAssessment.unitId, assessmentId: selectedAssessment.id, payload: { mark: 78 } }))}>
                    <CheckCircle2 size={15} /> Publish simulated mark (78%)
                  </ActionButton>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Deadline scenarios</p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton
                    disabled={busy || !canSimulateDelay}
                    onClick={() => void runDeadlineScenario("delay")}
                  >
                    <Clock3 size={15} /> Simulate processing delay
                  </ActionButton>
                  <ActionButton
                    disabled={
                      busy ||
                      !canSimulateMissing
                    }
                    onClick={() => void runDeadlineScenario("missing")}
                  >
                    <AlertTriangle size={15} /> Simulate missing mark
                  </ActionButton>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-slate-400">
                  Missing scenario confirms participation through the simulated source, then advances the demo clock by 30 days.
                </p>
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl border p-3 text-sm ${
                  feedback.outcome === "processed"
                    ? "border-teal-200 bg-teal-50 text-teal-900"
                    : feedback.outcome === "duplicate"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                <p className="font-semibold">
                  {feedback.outcome === "processed"
                    ? "Event processed"
                    : feedback.outcome === "duplicate"
                      ? "Duplicate ignored"
                      : feedback.outcome === "failed"
                        ? "Processing failed"
                        : "Event rejected"}
                </p>
                <p className="mt-1 text-xs leading-5">{feedback.message}</p>
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={replayLastEvent}
                disabled={busy || state.acceptedEvents.length === 0}
                className="text-xs font-medium text-[#1d4e80] hover:text-[#142b4a] disabled:text-slate-300"
              >
                Replay last event · duplicate check
              </button>
              <button
                type="button"
                onClick={resetSimulation}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-700 disabled:text-slate-300"
              >
                <RotateCcw size={13} /> Reset demo state
              </button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Event activity log</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Received events, validation results and automatic tracking updates.
              </p>
            </div>
            <Badge variant="outline">{state.processingLog.length} entries</Badge>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
                <FlaskConical aria-hidden="true" className="mx-auto text-slate-400" size={22} />
                <p className="mt-2 text-sm font-medium text-slate-700">No simulation events yet</p>
                <p className="mt-1 text-xs text-slate-500">Generate an assessment to begin the event lifecycle.</p>
              </div>
            ) : (
              <ol className="max-h-[720px] space-y-3 overflow-y-auto pr-1">
                {logs.map((entry) => (
                  <li key={entry.attemptId} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-800">
                        {eventLabels[entry.eventType] ?? entry.eventType}
                      </p>
                      <Badge variant={entry.outcome === "processed" ? "published" : entry.outcome === "duplicate" ? "pending" : "missing"}>
                        {entry.outcome}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Received {formatClock(entry.receivedAt)} · {students.find((student) => student.id === entry.studentId)?.name ?? entry.studentId} · Year {entry.academicYear}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {academicUnits.find((unit) => unit.id === entry.unitId)?.code ?? entry.unitId} · {entry.assessmentId}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-700">{entry.message}</p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      Status: {entry.statusBefore ?? "—"} → {entry.statusAfter ?? "—"}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-500">
        Changes are saved to the shared Neon demo-state database. Resetting the
        demonstration affects every visitor using this deployment.
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "slate" | "teal" | "amber" | "rose";
}) {
  const color =
    tone === "teal"
      ? "text-teal-700"
      : tone === "amber"
        ? "text-amber-700"
        : tone === "rose"
          ? "text-rose-700"
          : "text-slate-950";
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm text-slate-500">{label}</p>
        <p className={`mt-2 text-2xl font-semibold ${color}`}>{value}</p>
      </CardContent>
    </Card>
  );
}

function ActionButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-300"
    >
      {children}
    </button>
  );
}
