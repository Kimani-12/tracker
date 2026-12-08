import { NextResponse } from "next/server";

import { processTrackingEvent } from "@/lib/tracking/tracking-engine";
import { simulatedUniversityConnector } from "@/lib/tracking/simulated-university-connector";
import { readTrackingState, updateTrackingState } from "@/lib/tracking/demo-state-store";
import {
  dispatchLedgerSubmissions,
  enqueueLedgerSubmission,
} from "@/lib/verification/verification-service";
import type {
  EventProcessingLogEntry,
  TrackingEvent,
  TrackingEventDraft,
  TrackingState,
} from "@/types/academic";

function isEventDraft(value: unknown): value is TrackingEventDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  if (
    typeof draft.studentId !== "string" ||
    typeof draft.unitId !== "string" ||
    typeof draft.assessmentId !== "string" ||
    !Number.isInteger(draft.academicYear)
  ) {
    return false;
  }

  if (!draft.payload || typeof draft.payload !== "object") return false;
  const payload = draft.payload as Record<string, unknown>;
  switch (draft.type) {
    case "assessment.created":
      return (
        typeof payload.title === "string" &&
        (payload.kind === "CAT" ||
          payload.kind === "Examination" ||
          payload.kind === "Continuous assessment") &&
        typeof payload.assessmentDate === "string"
      );
    case "participation.confirmed":
      return typeof payload.participationReference === "string";
    case "marks.submitted":
      return typeof payload.submissionReference === "string";
    case "department.received":
      return typeof payload.receiptReference === "string";
    case "marks.published":
      return typeof payload.mark === "number";
    case "tracking.deadline-simulated":
      return (
        typeof payload.days === "number" &&
        (payload.scenario === "missing" || payload.scenario === "delay")
      );
    default:
      return false;
  }
}

function processEventSafely(state: TrackingState, event: TrackingEvent) {
  try {
    const processed = processTrackingEvent(
      state,
      event,
      simulatedUniversityConnector,
    );
    return { ...processed, failed: false };
  } catch (error) {
    console.error("Unexpected MarkTrial event processor failure.", error);
    const existingRecord = state.assessments.find(
      (record) => record.id === event.assessmentId,
    );
    const failure: EventProcessingLogEntry = {
      attemptId: `attempt-${state.processingLog.length + 1}`,
      eventId: event.eventId,
      eventType: event.type,
      outcome: "failed",
      sourceName: simulatedUniversityConnector.displayName,
      receivedAt: event.receivedAt,
      studentId: event.studentId,
      academicYear: event.academicYear,
      unitId: event.unitId,
      assessmentId: event.assessmentId,
      statusBefore: existingRecord?.status ?? null,
      statusAfter: existingRecord?.status ?? null,
      message: "The event processor failed unexpectedly. See server logs for details.",
    };
    return {
      state: {
        ...state,
        processingLog: [...state.processingLog, failure],
      },
      result: failure,
      failed: true,
    };
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  try {
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "An event draft is required." }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    if (typeof payload.replayEventId === "string") {
      const state = await readTrackingState();
      const originalEvent = state.acceptedEvents.find(
        (event) => event.eventId === payload.replayEventId,
      );
      if (!originalEvent) {
        return NextResponse.json(
          { error: "The selected event is not in the accepted event history." },
          { status: 404 },
        );
      }

      const response = await updateTrackingState((currentState) => {
        const processed = processEventSafely(currentState, originalEvent);
        return {
          state: enqueueLedgerSubmission(
            processed.state,
            originalEvent,
            processed.result.outcome,
          ),
          result: { entry: processed.result, failed: processed.failed },
        };
      });
      if (response.failed) {
        const updatedState = await readTrackingState();
        return NextResponse.json(
          { error: response.entry.message, state: updatedState, result: response.entry },
          { status: 500 },
        );
      }
      if (response.entry.outcome === "processed") {
        try {
          await dispatchLedgerSubmissions(response.entry.eventId);
        } catch (error) {
          console.error("Unable to submit processed event evidence to the ledger.", error);
        }
      }
      const updatedState = await readTrackingState();
      return NextResponse.json({
        state: updatedState,
        result: response.entry,
      });
    }

    const draft = payload.draft;
    if (!isEventDraft(draft)) {
      return NextResponse.json({ error: "Event draft is invalid." }, { status: 400 });
    }

    const response = await updateTrackingState((state) => {
      const event: TrackingEvent = simulatedUniversityConnector.createEvent(
        draft,
        state.demoClock,
      );
      const processed = processEventSafely(state, event);
      return {
        state: enqueueLedgerSubmission(
          processed.state,
          event,
          processed.result.outcome,
        ),
        result: { entry: processed.result, failed: processed.failed },
      };
    });

    if (response.failed) {
      const updatedState = await readTrackingState();
      return NextResponse.json(
        { error: response.entry.message, state: updatedState, result: response.entry },
        { status: 500 },
      );
    }
    if (response.entry.outcome === "processed") {
      try {
        await dispatchLedgerSubmissions(response.entry.eventId);
      } catch (error) {
        console.error("Unable to submit processed event evidence to the ledger.", error);
      }
    }
    const updatedState = await readTrackingState();
    return NextResponse.json({
      state: updatedState,
      result: response.entry,
    });
  } catch (error) {
    console.error("Unable to process MarkTrial simulation event.", error);
    return NextResponse.json(
      { error: "Unable to process the simulation event." },
      { status: 500 },
    );
  }
}
