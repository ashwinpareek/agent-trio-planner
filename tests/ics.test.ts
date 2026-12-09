import { describe, expect, it } from "vitest";
import { escapeIcs, planToIcs, shiftDate } from "@/lib/ics";
import type { TrioResult } from "@/lib/types";
import { goodPlan, input } from "./fixtures";

const result = {
  input,
  plan: goodPlan,
  breakdown: { summary: "", assumptions: [], steps: [] },
  rounds: [],
  remaining: [],
  mode: "gemini",
  durationMs: 1,
} as TrioResult;

describe("ics export", () => {
  it("escapes special characters", () => expect(escapeIcs("a,b;c\nd")).toBe(String.raw`a\,b\;c\nd`));
  it("shifts dates across month boundaries", () => {
    expect(shiftDate("2026-12-30", 0)).toBe("20261230");
    expect(shiftDate("2027-01-03", 5)).toBe("20261229");
  });
  it("creates one event per slot and per task", () => {
    const ics = planToIcs(result, new Date(Date.UTC(2026, 11, 9)));
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(goodPlan.schedule.length + goodPlan.checklist.length);
    expect(ics).toContain("DTSTART:20261230T100000");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261216"); // 14 days before
    expect(ics).toContain("\r\n");
  });
});
