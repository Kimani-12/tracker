import type {
  TrackingEvent,
  TrackingEventDraft,
  TrackingEventType,
} from "@/types/academic";
import type { AcademicSystemConnector } from "@/lib/tracking/connector-contract";

export const simulatedUniversityConnector: AcademicSystemConnector = {
  id: "marktrial-simulated-university",
  displayName: "Simulated university academic source",
  mode: "simulated",
  authorizedEventTypes: [
    "assessment.created",
    "participation.confirmed",
    "marks.submitted",
    "department.received",
    "marks.published",
    "tracking.deadline-simulated",
  ] satisfies readonly TrackingEventType[],
  createEvent(draft: TrackingEventDraft, receivedAt: string): TrackingEvent {
    const eventBase = {
      eventId: `demo-event-${crypto.randomUUID()}`,
      sourceConnectorId: this.id,
      receivedAt,
    };

    switch (draft.type) {
      case "assessment.created":
        return { ...eventBase, ...draft };
      case "participation.confirmed":
        return { ...eventBase, ...draft };
      case "marks.submitted":
        return { ...eventBase, ...draft };
      case "department.received":
        return { ...eventBase, ...draft };
      case "marks.published":
        return { ...eventBase, ...draft };
      case "tracking.deadline-simulated":
        return { ...eventBase, ...draft };
      default: {
        const exhaustiveCheck: never = draft;
        throw new Error(`Unsupported simulated event: ${exhaustiveCheck}`);
      }
    }
  },
};
