import { describe, expect, it } from "vitest";
import { fromMinutes, repairBudget, repairChecklist, repairPlan, repairSchedule } from "@/lib/repair";
import { budgetTotal, findOverlaps, hasBlockers, runRuleChecks } from "@/lib/validators";
import { TODAY, clone, goodPlan, input } from "./fixtures";

describe("repair", () => {
  it("formats minutes as HH:MM and clamps the day", () => {
    expect(fromMinutes(605)).toBe("10:05");
    expect(fromMinutes(-5)).toBe("00:00");
    expect(fromMinutes(5000)).toBe("23:59");
  });

  it("scales an overspent budget down to the limit and keeps contingency", () => {
    const plan = clone(goodPlan);
    plan.budget = [
      { category: "Venue", amount: 20000, note: "" },
      { category: "Food", amount: 15000, note: "" },
    ];
    const lines = repairBudget(plan, input.budget);
    expect(lines.reduce((s, l) => s + l.amount, 0)).toBeLessThanOrEqual(input.budget);
    expect(lines.some((l) => l.category === "Contingency" && l.amount >= input.budget * 0.05)).toBe(true);
  });

  it("removes overlaps and keeps slots inside the window", () => {
    const fixed = repairSchedule(
      [
        { start: "09:00", end: "11:00", title: "Early", owner: "x", notes: "" },
        { start: "10:30", end: "12:00", title: "Clash", owner: "x", notes: "" },
        { start: "15:30", end: "17:00", title: "Late", owner: "x", notes: "" },
      ],
      input,
    );
    expect(findOverlaps(fixed)).toHaveLength(0);
    expect(fixed.every((s) => s.start >= input.startTime && s.end <= input.endTime)).toBe(true);
  });

  it("pulls a slot after the event hours back inside them", () => {
    const fixed = repairSchedule([{ start: "20:00", end: "21:00", title: "Night", owner: "x", notes: "" }], input);
    expect(fixed).toEqual([{ start: "15:00", end: "16:00", title: "Night", owner: "x", notes: "" }]);
  });
  it("falls back to one main slot when the schedule is empty", () => {
    expect(repairSchedule([], input)).toEqual([
      { start: "10:00", end: "16:00", title: "Main event", owner: "Host", notes: "" },
    ]);
  });

  it("compresses tasks that need more time than is left", () => {
    const plan = clone(goodPlan);
    plan.checklist[0]!.daysBefore = 90;
    const list = repairChecklist(plan, input, TODAY);
    expect(list[0]!.daysBefore).toBe(21);
    expect(list[0]!.task.startsWith("URGENT")).toBe(true);
  });

  it("turns a broken plan into one with no blockers", () => {
    const plan = clone(goodPlan);
    plan.budget[0]!.amount = 50000;
    plan.schedule[1]!.end = "13:00";
    const repaired = repairPlan(plan, input, TODAY);
    expect(budgetTotal(repaired)).toBeLessThanOrEqual(input.budget);
    expect(hasBlockers(runRuleChecks(input, repaired, TODAY))).toBe(false);
  });
});
