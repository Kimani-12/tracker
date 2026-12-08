import { NextResponse } from "next/server";

import { resetTrackingState } from "@/lib/tracking/demo-state-store";

export async function POST() {
  try {
    const state = await resetTrackingState();
    return NextResponse.json(state, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Unable to reset MarkTrial tracking demo state.", error);
    return NextResponse.json(
      { error: "Unable to reset the simulation state." },
      { status: 500 },
    );
  }
}
