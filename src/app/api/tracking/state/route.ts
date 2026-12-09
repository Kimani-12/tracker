import { connection, NextResponse } from "next/server";

import { readTrackingState } from "@/lib/tracking/demo-state-store";

export async function GET() {
  await connection();
  try {
    const state = await readTrackingState();
    return NextResponse.json(state, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Unable to read MarkTrial tracking demo state.", error);
    return NextResponse.json(
      { error: "Unable to load the simulation state." },
      { status: 500 },
    );
  }
}
