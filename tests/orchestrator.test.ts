import { describe, expect, it, vi } from "vitest";
import { runTrio, MAX_ROUNDS } from "@/lib/agents/orchestrator";
import { createOfflineAgents, type TrioAgents } from "@/lib/agents/agents";
import { budgetTotal, findOverlaps, hasBlockers, runRuleChecks } from "@/lib/validators";
import type { Breakdown, TrioEvent } from "@/lib/types";
import { TODAY, clone, goodPlan, input } from "./fixtures";

const breakdown: Breakdown = {
  summary: "Workshop plan",
  assumptions: [],
  steps: [
    { id: "S1", title: "Schedule", deliverable: "schedule", assignee: "workhorse", instructions: "" },
    { id: "S2", title: "Budget", deliverable: "budget", assignee: "workhorse", instructions: "" },
    { id: "S3", title: "Checklist", deliverable: "checklist", assignee: "workhorse", instructions: "" },
  ],
};

function badPlan() {
  const plan = clone(goodPlan);
  plan.budget[0]!.amount = 15000; // overspend
  return plan;
}

describe("runTrio", () => {
  it("sends a broken draft back and approves the fix", async () => {
    const workhorse = vi.fn().mockResolvedValueOnce(badPlan()).mockResolvedValueOnce(clone(goodPlan));
    const agents: TrioAgents = {
      mode: "gemini",
      mastermind: vi.fn().mockResolvedValue(breakdown),
      workhorse,
      devilReview: vi.fn().mockResolvedValue([]),
    };
    const events: TrioEvent[] = [];
    const result = await runTrio(input, agents, (e) => events.push(e), TODAY);

    expect(result.rounds).toHaveLength(2);
    expect(result.rounds[0]!.approved).toBe(false);
    expect(result.rounds[0]!.issues.map((i) => i.code)).toContain("BUDGET_OVER");
    expect(result.rounds[1]!.approved).toBe(true);
    // Feedback with the issues was passed back to Workhorse.
    expect(workhorse.mock.calls[1]![2].issues.length).toBeGreaterThan(0);
    expect(events.at(-1)?.type).toBe("result");
    expect(events.some((e) => e.type === "breakdown")).toBe(true);
  });

  it("applies deterministic repair when Workhorse never fixes the plan", async () => {
    const agents: TrioAgents = {
      mode: "gemini",
      mastermind: vi.fn().mockResolvedValue(breakdown),
      workhorse: vi.fn().mockImplementation(async () => badPlan()),
      devilReview: vi.fn().mockResolvedValue([]),
    };
    const result = await runTrio(input, agents, () => {}, TODAY);
    expect(result.rounds).toHaveLength(MAX_ROUNDS + 1);
    expect(result.rounds.at(-1)!.approved).toBe(true);
    expect(budgetTotal(result.plan)).toBeLessThanOrEqual(input.budget);
    expect(hasBlockers(runRuleChecks(input, result.plan, TODAY))).toBe(false);
  });

  it("repairs when a fix request throws", async () => {
    const agents: TrioAgents = {
      mode: "gemini",
      mastermind: vi.fn().mockResolvedValue(breakdown),
      workhorse: vi.fn().mockResolvedValueOnce(badPlan()).mockRejectedValue(new Error("quota")),
      devilReview: vi.fn().mockResolvedValue([]),
    };
    const result = await runTrio(input, agents, () => {}, TODAY);
    expect(result.rounds.at(-1)!.approved).toBe(true);
  });

  it("merges AI review issues with rule issues and survives a failing AI review", async () => {
    const aiIssue = {
      code: "NO_POWER_BACKUP",
      severity: "blocker" as const,
      area: "general" as const,
      message: "No power backup",
      fix: "Rent a generator",
      source: "ai" as const,
    };
    const devilReview = vi.fn().mockResolvedValueOnce([aiIssue]).mockRejectedValueOnce(new Error("down"));
    const agents: TrioAgents = {
      mode: "gemini",
      mastermind: vi.fn().mockResolvedValue(breakdown),
      workhorse: vi.fn().mockResolvedValue(clone(goodPlan)),
      devilReview,
    };
    const result = await runTrio(input, agents, () => {}, TODAY);
    expect(result.rounds[0]!.issues).toContainEqual(aiIssue);
    expect(result.rounds[1]!.approved).toBe(true);
  });

  it("offline agents produce an approved, valid plan for every event type", async () => {
    for (const eventType of ["College fest", "Workshop", "Birthday party", "Conference", "Other"] as const) {
      const inp = { ...input, eventType, guests: 120, budget: 90000 };
      const result = await runTrio(inp, createOfflineAgents(TODAY), () => {}, TODAY);
      expect(result.mode).toBe("offline");
      expect(budgetTotal(result.plan)).toBeLessThanOrEqual(inp.budget);
      expect(findOverlaps(result.plan.schedule)).toHaveLength(0);
      expect(hasBlockers(result.remaining)).toBe(false);
    }
  });

  it("offline agents handle an event happening today", async () => {
    const inp = { ...input, date: "2026-12-09" };
    const result = await runTrio(inp, createOfflineAgents(TODAY), () => {}, TODAY);
    expect(result.plan.checklist.every((c) => c.daysBefore === 0)).toBe(true);
  });
});
