import { describe, expect, it, vi } from "vitest";
import { EventInputSchema, type Breakdown } from "@/lib/types";
import { diffPlans } from "@/lib/diff";
import { repairSchedule } from "@/lib/repair";
import { runTrio } from "@/lib/agents/orchestrator";
import type { TrioAgents } from "@/lib/agents/agents";
import { TODAY, clone, goodPlan, input } from "./fixtures";

describe("date validation", () => {
  it("rejects dates that do not exist", () => {
    const base = { eventType: "Workshop", budget: 20000, guests: 50 };
    expect(EventInputSchema.safeParse({ ...base, date: "2027-02-31" }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...base, date: "2027-13-10" }).success).toBe(false);
    expect(EventInputSchema.safeParse({ ...base, date: "2028-02-29" }).success).toBe(true);
  });
});

describe("diffPlans", () => {
  it("lists budget, schedule and checklist changes", () => {
    const after = clone(goodPlan);
    after.budget[0]!.amount = 5000;
    after.budget.push({ category: "First aid", amount: 500, note: "" });
    after.schedule[3]!.end = "15:30";
    after.checklist.push({ task: "Arrange first-aid kit", owner: "Host", daysBefore: 1, priority: "high" });
    const changes = diffPlans(goodPlan, after);
    expect(changes).toContain("Budget: Venue & AV ₹6,000 → ₹5,000");
    expect(changes.some((c) => c.startsWith('Budget: added "First aid"'))).toBe(true);
    expect(changes).toContain('Schedule: "Session 2" 13:30–16:00 → 13:30–15:30');
    expect(changes).toContain('Checklist: added "Arrange first-aid kit"');
  });
  it("is empty when nothing changed", () => expect(diffPlans(goodPlan, clone(goodPlan))).toEqual([]));
});

describe("repairSchedule", () => {
  it("shortens slots to fit instead of dropping them", () => {
    const tooLong = goodPlan.schedule.map((s) => ({ ...s, end: s.start === "13:30" ? "18:00" : s.end }));
    const fixed = repairSchedule(tooLong, input);
    expect(fixed).toHaveLength(goodPlan.schedule.length);
    expect(fixed.at(-1)!.end).toBe("16:00");
  });
});

describe("final status", () => {
  const breakdown: Breakdown = { summary: "", assumptions: [], steps: [] };
  it("keeps unresolved AI blockers and never marks the plan approved", async () => {
    const risk = {
      code: "NO_PERMISSION",
      severity: "blocker" as const,
      area: "general" as const,
      message: "No police permission",
      fix: "Apply",
      source: "ai" as const,
    };
    const agents: TrioAgents = {
      mode: "gemini",
      mastermind: vi.fn().mockResolvedValue(breakdown),
      workhorse: vi.fn().mockImplementation(async () => clone(goodPlan)),
      devilReview: vi.fn().mockResolvedValue([risk]),
    };
    const result = await runTrio(input, agents, () => {}, TODAY);
    expect(result.rounds.at(-1)!.approved).toBe(false);
    expect(result.remaining).toContainEqual(risk);
  });
  it("records when the AI review was unavailable", async () => {
    const agents: TrioAgents = {
      mode: "gemini",
      mastermind: vi.fn().mockResolvedValue(breakdown),
      workhorse: vi.fn().mockResolvedValue(clone(goodPlan)),
      devilReview: vi.fn().mockRejectedValue(new Error("down")),
    };
    const result = await runTrio(input, agents, () => {}, TODAY);
    expect(result.rounds[0]!.aiReviewed).toBe(false);
  });
});
