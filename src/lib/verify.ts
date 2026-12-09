/**
 * Verification report: every line is computed from the plan with the same
 * deterministic checks Devil's Advocate uses, so nothing is hard-coded as passing.
 */
import type { EventInput, TrioResult } from "./types";
import {
  budgetTotal,
  daysUntil,
  findOverlaps,
  inCategory,
  isContingency,
  MIN_FOOD_PER_GUEST,
  toMinutes,
} from "./validators";
import { inr } from "./format";

export interface Check {
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

export function verify(
  input: EventInput,
  result: Pick<TrioResult, "plan" | "rounds" | "remaining">,
  today: Date = new Date(),
): Check[] {
  const { plan } = result;
  const total = budgetTotal(plan);
  const contingency = plan.budget.filter(isContingency).reduce((s, l) => s + l.amount, 0);
  const food = plan.budget.filter((l) => inCategory(l, "food")).reduce((s, l) => s + l.amount, 0);
  const perGuest = Math.round(food / Math.max(1, input.guests));
  const clashes = findOverlaps(plan.schedule).length;
  const outside = plan.schedule.filter(
    (s) => s.start < input.startTime || s.end > input.endTime || toMinutes(s.end) <= toMinutes(s.start),
  ).length;
  const lead = daysUntil(input.date, today);
  const late = plan.checklist.filter((c) => c.daysBefore > Math.max(0, lead)).length;
  const aiRounds = result.rounds.filter((r) => r.aiReviewed).length;
  const openRisks = result.remaining.filter((i) => i.severity === "blocker").length;
  const pct = Math.round((contingency / input.budget) * 100);

  return [
    {
      label: "Budget within limit",
      status: total <= input.budget ? "pass" : "fail",
      detail: `${inr(total)} of ${inr(input.budget)}`,
    },
    { label: "No clashing slots", status: clashes === 0 ? "pass" : "fail", detail: `${clashes} clash(es)` },
    {
      label: "Slots inside event hours",
      status: outside === 0 ? "pass" : "fail",
      detail: `${input.startTime}–${input.endTime}`,
    },
    {
      label: "Contingency 5–10%",
      status: pct >= 5 ? "pass" : contingency > 0 ? "warn" : "fail",
      detail: `${pct}% (${inr(contingency)})`,
    },
    {
      label: "Food per guest",
      status: food === 0 ? "warn" : perGuest >= MIN_FOOD_PER_GUEST ? "pass" : "warn",
      detail: food ? `${inr(perGuest)} per guest` : "no food line",
    },
    {
      label: "Tasks fit the time left",
      status: late === 0 ? "pass" : "warn",
      detail: `${Math.max(0, lead)} day(s) left`,
    },
    {
      label: "AI risk review",
      status: aiRounds > 0 ? "pass" : "warn",
      detail: aiRounds > 0 ? `ran in ${aiRounds} round(s)` : "code checks only",
    },
    { label: "Open blockers", status: openRisks === 0 ? "pass" : "fail", detail: `${openRisks}` },
  ];
}
