import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness probe for Cloud Run / uptime checks. Reveals no secrets. */
export function GET() {
  return NextResponse.json({ status: "ok", gemini: Boolean(process.env.GEMINI_API_KEY) });
}
