import { describe, expect, it } from "vitest";
import { budgetTotal, daysUntil, findOverlaps, hasBlockers, runRuleChecks, toMinutes } from "@/lib/validators";
import { TODAY, clone, goodPlan, input } from "./fixtures";

const codes = (plan = goodPlan, inp = input) => runRuleChecks(inp, plan, TODAY).map((i) => i.code);

describe("helpers", () => {
  it("converts HH:MM to minutes", () => {
    expect(toMinutes("00:00")).toBe(0);
    expect(toMinutes("13:45")).toBe(825);
  });
  it("sums the budget", () => expect(budgetTotal(goodPlan)).toBe(20000));
  it("counts days until the event", () => {
    expect(daysUntil("2026-12-30", TODAY)).toBe(21);
    expect(daysUntil("2026-12-09", TODAY)).toBe(0);
    expect(daysUntil("2026-12-01", TODAY)).toBe(-8);
  });
  it("finds overlapping slots only", () => {
    expect(findOverlaps(goodPlan.schedule)).toHaveLength(0);
    const plan = clone(goodPlan);
    plan.schedule[1]!.end = "13:00";
    expect(findOverlaps(plan.schedule)).toHaveLength(1);
  });
  it("treats touching slots as non-overlapping", () => {
    expect(
      findOverlaps([
        { start: "10:00", end: "11:00", title: "A", owner: "x", notes: "" },
        { start: "11:00", end: "12:00", title: "B", owner: "x", notes: "" },
      ]),
    ).toHaveLength(0);
  });
});

describe("runRuleChecks", () => {
  it("approves a sound plan", () => {
    const issues = runRuleChecks(input, goodPlan, TODAY);
    expect(hasBlockers(issues)).toBe(false);
    expect(issues).toHaveLength(0);
  });

  it("blocks a plan that overspends", () => {
    const plan = clone(goodPlan);
    plan.budget[0]!.amount = 9000;
    expect(codes(plan)).toContain("BUDGET_OVER");
    expect(hasBlockers(runRuleChecks(input, plan, TODAY))).toBe(true);
  });

  it("warns when most of the budget is unallocated", () => {
    const plan = clone(goodPlan);
    plan.budget[1]!.amount = 1000;
    expect(codes(plan)).toContain("BUDGET_UNDERUSED");
  });

  it("blocks a missing contingency line", () => {
    const plan = clone(goodPlan);
    plan.budget = plan.budget.filter((b) => b.category !== "Contingency");
    expect(codes(plan)).toContain("MISSING_CONTINGENCY");
  });

  it("warns about a tiny contingency", () => {
    const plan = clone(goodPlan);
    plan.budget[4]!.amount = 200;
    expect(codes(plan)).toContain("CONTINGENCY_LOW");
  });

  it("flags unrealistic food cost per guest", () => {
    const plan = clone(goodPlan);
    plan.budget[1]!.amount = 1000;
    expect(codes(plan)).toContain("FOOD_PER_GUEST_LOW");
  });

  it("flags clashing, inverted and out-of-window slots", () => {
    const plan = clone(goodPlan);
    plan.schedule.push({ start: "12:00", end: "12:45", title: "Panel", owner: "Host", notes: "" });
    plan.schedule.push({ start: "15:00", end: "14:00", title: "Broken", owner: "Host", notes: "" });
    plan.schedule.push({ start: "16:00", end: "17:00", title: "Late", owner: "Host", notes: "" });
    const c = codes(plan);
    expect(c).toContain("SLOT_CLASH");
    expect(c).toContain("SLOT_INVALID");
    expect(c).toContain("SLOT_OUTSIDE_WINDOW");
  });

  it("warns about tasks that needed more lead time than remains", () => {
    const plan = clone(goodPlan);
    plan.checklist[0]!.daysBefore = 60;
    expect(codes(plan)).toContain("TASK_TOO_LATE");
  });

  it("blocks a past event date", () => {
    expect(codes(goodPlan, { ...input, date: "2026-01-01" })).toContain("DATE_PAST");
  });

  it("warns when nothing is high priority", () => {
    const plan = clone(goodPlan);
    plan.checklist.forEach((c) => (c.priority = "low"));
    expect(codes(plan)).toContain("NO_PRIORITIES");
  });

  it("requires event-type essentials (birthday needs decor)", () => {
    expect(codes(goodPlan, { ...input, eventType: "Birthday party" })).toContain("MISSING_DECOR");
  });

  it("marks every rule issue with source 'rule'", () => {
    const plan = clone(goodPlan);
    plan.budget[0]!.amount = 99999;
    expect(runRuleChecks(input, plan, TODAY).every((i) => i.source === "rule")).toBe(true);
  });
});
