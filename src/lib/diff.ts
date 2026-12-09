/**
 * Human-readable diff between two drafts, so the review trail shows exactly what
 * Workhorse changed after Devil's Advocate sent the plan back.
 */
import type { Plan } from "./types";
import { inr } from "./format";

const MAX_CHANGES = 8;

export function diffPlans(before: Plan, after: Plan): string[] {
  const changes: string[] = [];

  const oldBudget = new Map(before.budget.map((b) => [b.category.toLowerCase(), b]));
  const newBudget = new Map(after.budget.map((b) => [b.category.toLowerCase(), b]));
  for (const [key, line] of newBudget) {
    const prev = oldBudget.get(key);
    if (!prev) changes.push(`Budget: added "${line.category}" ${inr(line.amount)}`);
    else if (prev.amount !== line.amount)
      changes.push(`Budget: ${line.category} ${inr(prev.amount)} → ${inr(line.amount)}`);
  }
  for (const [key, line] of oldBudget) {
    if (!newBudget.has(key)) changes.push(`Budget: removed "${line.category}"`);
  }

  const oldSlots = new Map(before.schedule.map((s) => [s.title.toLowerCase(), s]));
  const newTitles = new Set(after.schedule.map((s) => s.title.toLowerCase()));
  for (const slot of after.schedule) {
    const prev = oldSlots.get(slot.title.toLowerCase());
    if (!prev) changes.push(`Schedule: added "${slot.title}" ${slot.start}–${slot.end}`);
    else if (prev.start !== slot.start || prev.end !== slot.end) {
      changes.push(`Schedule: "${slot.title}" ${prev.start}–${prev.end} → ${slot.start}–${slot.end}`);
    }
  }
  for (const slot of before.schedule) {
    if (!newTitles.has(slot.title.toLowerCase())) changes.push(`Schedule: removed "${slot.title}"`);
  }

  const oldTasks = new Set(before.checklist.map((c) => c.task.toLowerCase()));
  const added = after.checklist.filter((c) => !oldTasks.has(c.task.toLowerCase()));
  for (const task of added) changes.push(`Checklist: added "${task.task}"`);

  return changes.length > MAX_CHANGES
    ? [...changes.slice(0, MAX_CHANGES - 1), `…and ${changes.length - MAX_CHANGES + 1} more`]
    : changes;
}
