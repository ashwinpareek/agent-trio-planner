import { describe, expect, it } from "vitest";
import { verify } from "@/lib/verify";
import { TODAY, clone, goodPlan, input } from "./fixtures";

const base = {
  plan: goodPlan,
  rounds: [{ round: 1, issues: [], approved: true, aiReviewed: true, changes: [] }],
  remaining: [],
};

describe("verification report", () => {
  it("passes every check for a sound plan", () => {
    expect(verify(input, base, TODAY).every((c) => c.status === "pass")).toBe(true);
  });
  it("fails the budget check under a 20% cut (stress test)", () => {
    const checks = verify({ ...input, budget: 16000 }, base, TODAY);
    expect(checks.find((c) => c.label === "Budget within limit")?.status).toBe("fail");
  });
  it("flags code-only reviews and open blockers", () => {
    const plan = clone(goodPlan);
    const checks = verify(
      input,
      {
        plan,
        rounds: [{ round: 1, issues: [], approved: false, aiReviewed: false, changes: [] }],
        remaining: [{ code: "X", severity: "blocker", area: "general", message: "", fix: "", source: "ai" }],
      },
      TODAY,
    );
    expect(checks.find((c) => c.label === "AI risk review")?.status).toBe("warn");
    expect(checks.find((c) => c.label === "Open blockers")?.status).toBe("fail");
  });
});
