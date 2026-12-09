/**
 * Deterministic repairs. Used by the offline Workhorse and as a final safety net
 * so the user never receives a plan with a broken budget or clashing slots.
 */
import type { EventInput, Plan, ScheduleItem } from "./types";
import { budgetTotal, daysUntil, toMinutes } from "./validators";

export function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(total, 23 * 60 + 59));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const isContingency = (category: string) => /contingen|buffer|emergency|reserve/i.test(category);

/** Ensures a 5–10% contingency and a total at or below the budget. */
export function repairBudget(plan: Plan, budget: number): Plan["budget"] {
  let lines = plan.budget.map((l) => ({ ...l }));
  const target = Math.round(budget * 0.07);
  const existing = lines.filter((l) => isContingency(l.category)).reduce((s, l) => s + l.amount, 0);
  if (existing < budget * 0.05) {
    lines = lines.filter((l) => !isContingency(l.category));
    lines.push({ category: "Contingency", amount: target, note: "Buffer for price changes and last-minute needs" });
  }
  const contingency = lines.filter((l) => isContingency(l.category)).reduce((s, l) => s + l.amount, 0);
  const others = lines.filter((l) => !isContingency(l.category));
  const othersTotal = others.reduce((s, l) => s + l.amount, 0);
  const available = budget - contingency;
  if (othersTotal > available && othersTotal > 0) {
    const ratio = available / othersTotal;
    for (const line of others) line.amount = Math.floor(line.amount * ratio);
  }
  // Rounding can leave the total a few rupees under; that is acceptable (never over).
  return lines;
}

/** Sorts slots, keeps them in the event window and removes overlaps by shifting later slots. */
export function repairSchedule(schedule: ScheduleItem[], input: EventInput): ScheduleItem[] {
  const windowStart = toMinutes(input.startTime);
  const windowEnd = toMinutes(input.endTime);
  const sorted = [...schedule].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const result: ScheduleItem[] = [];
  let cursor = windowStart;
  for (const item of sorted) {
    const duration = Math.max(15, toMinutes(item.end) - toMinutes(item.start));
    const start = Math.max(cursor, toMinutes(item.start), windowStart);
    if (start >= windowEnd) break;
    const end = Math.min(start + duration, windowEnd);
    result.push({ ...item, start: fromMinutes(start), end: fromMinutes(end) });
    cursor = end;
  }
  return result.length > 0
    ? result
    : [{ start: input.startTime, end: input.endTime, title: "Main event", owner: "Host", notes: "" }];
}

export function repairChecklist(plan: Plan, input: EventInput, today: Date = new Date()): Plan["checklist"] {
  const lead = Math.max(0, daysUntil(input.date, today));
  return plan.checklist.map((c) =>
    c.daysBefore > lead
      ? { ...c, daysBefore: lead, priority: "high" as const, task: c.task.startsWith("URGENT") ? c.task : `URGENT: ${c.task}` }
      : c,
  );
}

export function repairPlan(plan: Plan, input: EventInput, today: Date = new Date()): Plan {
  const repaired: Plan = {
    ...plan,
    budget: repairBudget(plan, input.budget),
    schedule: repairSchedule(plan.schedule, input),
    checklist: repairChecklist(plan, input, today),
  };
  if (budgetTotal(repaired) > input.budget) {
    throw new Error("Budget repair failed");
  }
  return repaired;
}
