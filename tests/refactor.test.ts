import { describe, expect, it, vi } from "vitest";
import { icsFileName, planToText } from "@/lib/planText";
import { groupByLead } from "@/components/results/ChecklistPanel";
import { blockersFixed } from "@/components/results/SummaryStats";
import { withRetry } from "@/lib/agents/gemini";
import type { ReviewRound, TrioResult } from "@/lib/types";
import { goodPlan, input } from "./fixtures";

describe("plan exports", () => {
  it("makes safe calendar file names", () => {
    expect(icsFileName("Riya's 21st! Party")).toBe("riya-s-21st-party.ics");
    expect(icsFileName("")).toBe("event.ics");
  });
  it("includes every section in the text export", () => {
    const text = planToText({ input, plan: goodPlan } as TrioResult);
    expect(text).toContain("BUDGET");
    expect(text.match(/\[ \]/g)).toHaveLength(goodPlan.checklist.length);
  });
});

describe("result helpers", () => {
  it("groups checklist items by lead time, earliest first", () => {
    const groups = groupByLead(goodPlan.checklist);
    expect(groups.map(([bucket]) => bucket)).toEqual(["2+ weeks before", "1–2 weeks before"]);
  });
  it("counts blockers only in rounds that were sent back", () => {
    const issue = {
      code: "X",
      severity: "blocker" as const,
      area: "budget" as const,
      message: "",
      fix: "",
      source: "rule" as const,
    };
    const rounds: ReviewRound[] = [
      { round: 1, approved: false, aiReviewed: true, changes: [], issues: [issue, { ...issue, severity: "warning" }] },
      { round: 2, approved: true, aiReviewed: true, changes: [], issues: [issue] },
    ];
    expect(blockersFixed(rounds)).toBe(1);
  });
});

describe("withRetry", () => {
  it("retries once and returns the second result", async () => {
    const call = vi.fn().mockRejectedValueOnce(new Error("flaky")).mockResolvedValueOnce("ok");
    await expect(withRetry(call)).resolves.toBe("ok");
    expect(call).toHaveBeenCalledTimes(2);
  });
  it("aborts a call that exceeds the timeout", async () => {
    let aborted = false;
    const call = (signal: AbortSignal) =>
      new Promise<string>((_, reject) => {
        signal.addEventListener("abort", () => {
          aborted = true;
          reject(new Error("timeout"));
        });
      });
    let message = "";
    try {
      await withRetry(call, 1, 10);
    } catch (e) {
      message = (e as Error).message;
    }
    expect(aborted).toBe(true);
    expect(message).toBe("timeout");
  });
});

describe("isClientError", () => {
  it("does not retry quota or auth failures", async () => {
    const { isClientError } = await import("@/lib/agents/gemini");
    expect(isClientError(new Error('{"error":{"code":429,"message":"quota"}}'))).toBe(true);
    expect(isClientError(new Error("Gateway HTTP 403: denied"))).toBe(true);
    expect(isClientError(new Error("socket hang up"))).toBe(false);
    const call = vi.fn().mockRejectedValue(new Error('{"error":{"code":429}}'));
    await expect(withRetry(call)).rejects.toThrow();
    expect(call).toHaveBeenCalledTimes(1);
  });
});
