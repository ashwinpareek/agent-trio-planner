/** Plain-text and file exports of a plan. */
import type { TrioResult } from "./types";
import { budgetTotal } from "./validators";
import { formatDate, inr } from "./format";
import { planToIcs } from "./ics";

/** Plain-text version of the plan for pasting into WhatsApp or notes. */
export function planToText(result: TrioResult): string {
  const { plan, input } = result;
  return [
    `${plan.title} · ${formatDate(input.date)} · ${input.guests} guests · ${inr(input.budget)}`,
    "",
    "SCHEDULE",
    ...plan.schedule.map((s) => `${s.start}–${s.end}  ${s.title} (${s.owner})`),
    "",
    "BUDGET",
    ...plan.budget.map((b) => `${b.category}: ${inr(b.amount)}`),
    `Total: ${inr(budgetTotal(plan))} of ${inr(input.budget)}`,
    "",
    "CHECKLIST",
    ...plan.checklist.map((c) => `[ ] ${c.task} (${c.owner}, ${c.daysBefore} days before, ${c.priority})`),
  ].join("\n");
}

/** File name derived from the plan title, safe for every OS. */
export const icsFileName = (title: string): string => `${title.replace(/[^\w-]+/g, "-").toLowerCase() || "event"}.ics`;

/** Triggers a browser download of the plan as an .ics calendar file. */
export function downloadIcs(result: TrioResult): void {
  const blob = new Blob([planToIcs(result)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = icsFileName(result.plan.title);
  link.click();
  URL.revokeObjectURL(url);
}
