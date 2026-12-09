/**
 * Deterministic repairs. Used by the offline Workhorse and as a final safety net
 * so the user never receives a plan with a broken budget or clashing slots.
 */
import type { EventInput, Plan, ScheduleItem } from "./types";
import { budgetTotal, daysUntil, isContingency, toMinutes } from "./validators";

export function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(total, 23 * 60 + 59));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Ensures a 5–10% contingency and a total at or below the budget. */
export function repairBudget(plan: Plan, budget: number): Plan["budget"] {
  let lines = plan.budget.map((l) => ({ ...l }));
  const target = Math.round(budget * 0.07);
  const existing = lines.filter((l) => isContingency(l)).reduce((s, l) => s + l.amount, 0);
  if (existing < budget * 0.05) {
    lines = lines.filter((l) => !isContingency(l));
    lines.push({ category: "Contingency", amount: target, note: "Buffer for price changes and last-minute needs" });
  }
  const contingency = lines.filter((l) => isContingency(l)).reduce((s, l) => s + l.amount, 0);
  const others = lines.filter((l) => !isContingency(l));
  const othersTotal = others.reduce((s, l) => s + l.amount, 0);
  const available = budget - contingency;
  if (othersTotal > available && othersTotal > 0) {
    const ratio = available / othersTotal;
    for (const line of others) line.amount = Math.floor(line.amount * ratio);
  }
  // Rounding can leave the total a few rupees under; that is acceptable (never over).
  return lines;
}

/**
 * Sorts slots and lays them end to end inside the event window. If they do not fit,
 * every slot is shortened proportionally (minimum 10 minutes) instead of being dropped.
 */
export function repairSchedule(schedule: ScheduleItem[], input: EventInput): ScheduleItem[] {
  const windowStart = toMinutes(input.startTime);
  const windowEnd = toMinutes(input.endTime);
  const sorted = [...schedule].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  if (sorted.length === 0)
    return [{ start: input.startTime, end: input.endTime, title: "Main event", owner: "Host", notes: "" }];
  const durations = sorted.map((s) => Math.max(10, toMinutes(s.end) - toMinutes(s.start)));
  const total = durations.reduce((a, b) => a + b, 0);
  const scale = total > windowEnd - windowStart ? (windowEnd - windowStart) / total : 1;
  let cursor = windowStart;
  return sorted.map((item, i) => {
    const isLast = i === sorted.length - 1;
    const length = Math.max(10, Math.floor(durations[i]! * scale));
    const start = Math.max(cursor, scale === 1 ? Math.min(toMinutes(item.start), windowEnd - length) : cursor);
    const end = isLast && scale < 1 ? windowEnd : Math.min(start + length, windowEnd);
    cursor = end;
    return {
      ...item,
      start: fromMinutes(start),
      end: fromMinutes(end),
      notes: scale < 1 && !item.notes ? "Shortened to fit the event hours" : item.notes,
    };
  });
}

export function repairChecklist(plan: Plan, input: EventInput, today: Date = new Date()): Plan["checklist"] {
  const lead = Math.max(0, daysUntil(input.date, today));
  return plan.checklist.map((c) =>
    c.daysBefore > lead
      ? {
          ...c,
          daysBefore: lead,
          priority: "high" as const,
          task: c.task.startsWith("URGENT") ? c.task : `URGENT: ${c.task}`,
        }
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
