import { NextResponse } from "next/server";
import { geminiKeys } from "@/lib/agents/providers";

export const dynamic = "force-dynamic";

/** Liveness probe for Cloud Run / uptime checks. Reports only whether Gemini is configured. */
export function GET() {
  return NextResponse.json(
    { status: "ok", gemini: geminiKeys(process.env).length > 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
