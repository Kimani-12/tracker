import type {
  TrackingEvent,
  TrackingEventDraft,
  TrackingEventType,
} from "@/types/academic";

export interface AcademicSystemConnector {
  id: string;
  displayName: string;
  mode: "simulated" | "live";
  authorizedEventTypes: readonly TrackingEventType[];
  createEvent(draft: TrackingEventDraft, receivedAt: string): TrackingEvent;
}
