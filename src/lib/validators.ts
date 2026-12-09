/**
 * Deterministic checks run by the Devil's Advocate before it asks Gemini.
 * Arithmetic and time maths are done in code, never trusted to the model.
 */
import type { EventInput, Issue, Plan, ScheduleItem } from "./types";

/** "HH:MM" -> minutes since midnight. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function budgetTotal(plan: Pick<Plan, "budget">): number {
  return plan.budget.reduce((sum, line) => sum + line.amount, 0);
}

/** Whole days from `from` to the event date (negative when the date is past). */
export function daysUntil(date: string, from: Date = new Date()): number {
  const event = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  const today = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((event - today) / 86_400_000);
}

/** Returns pairs of schedule items whose time ranges overlap. */
export function findOverlaps(schedule: ScheduleItem[]): Array<[ScheduleItem, ScheduleItem]> {
  const sorted = [...schedule].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const clashes: Array<[ScheduleItem, ScheduleItem]> = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]!;
      const b = sorted[j]!;
      if (toMinutes(b.start) >= toMinutes(a.end)) break;
      clashes.push([a, b]);
    }
  }
  return clashes;
}

/** Budget categories every event of a type is expected to cover. */
const ESSENTIALS: Record<string, string[]> = {
  default: ["venue", "food", "contingency"],
  "Birthday party": ["food", "decor", "contingency"],
  Workshop: ["venue", "food", "material", "contingency"],
  Hackathon: ["venue", "food", "prize", "contingency"],
  "College fest": ["venue", "food", "sound", "security", "contingency"],
  Conference: ["venue", "food", "av", "contingency"],
};

const CATEGORY_ALIASES: Record<string, string[]> = {
  venue: ["venue", "hall", "space", "rent", "location"],
  food: ["food", "catering", "snack", "meal", "refreshment", "lunch", "dinner", "cake"],
  contingency: ["contingency", "buffer", "emergency", "misc", "reserve"],
  decor: ["decor", "decoration", "balloon", "theme"],
  material: ["material", "kit", "stationery", "print"],
  prize: ["prize", "award", "swag", "goodies"],
  sound: ["sound", "audio", "dj", "music", "stage"],
  security: ["security", "safety", "first aid", "medical"],
  av: ["av", "audio", "projector", "tech", "sound"],
};

/** Whole-word match, so "av" does not match "travel" and "decor" still matches "decoration". */
function matchesAlias(text: string, alias: string): boolean {
  return new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(text);
}

/** True when a budget line belongs to the given category (by name or note). */
export function inCategory(line: { category: string; note?: string }, category: string): boolean {
  const aliases = CATEGORY_ALIASES[category] ?? [category];
  return aliases.some((alias) => matchesAlias(`${line.category} ${line.note ?? ""}`, alias));
}

/** Single definition of a contingency line, shared with repair.ts. */
export const isContingency = (line: { category: string }): boolean =>
  CATEGORY_ALIASES.contingency!.some((alias) => matchesAlias(line.category, alias));

function hasCategory(plan: Plan, essential: string): boolean {
  return plan.budget.some((line) => inCategory(line, essential));
}

function issue(code: string, severity: Issue["severity"], area: Issue["area"], message: string, fix: string): Issue {
  return { code, severity, area, message, fix, source: "rule" };
}

/** Minimum believable food spend per guest (INR) used for a sanity check. */
export const MIN_FOOD_PER_GUEST = 80;

export function runRuleChecks(input: EventInput, plan: Plan, today: Date = new Date()): Issue[] {
  const issues: Issue[] = [];
  const total = budgetTotal(plan);

  // Budget
  if (total > input.budget) {
    issues.push(
      issue(
        "BUDGET_OVER",
        "blocker",
        "budget",
        `Budget lines add up to ₹${total.toLocaleString("en-IN")}, which is ₹${(total - input.budget).toLocaleString("en-IN")} over the ₹${input.budget.toLocaleString("en-IN")} limit.`,
        "Reduce the largest lines so the total is at or below the budget.",
      ),
    );
  } else if (total < input.budget * 0.8) {
    issues.push(
      issue(
        "BUDGET_UNDERUSED",
        "warning",
        "budget",
        `Only ₹${total.toLocaleString("en-IN")} of ₹${input.budget.toLocaleString("en-IN")} is allocated.`,
        "Allocate the remainder to contingency or a named category.",
      ),
    );
  }

  const essentials = ESSENTIALS[input.eventType] ?? ESSENTIALS.default!;
  for (const essential of essentials) {
    if (!hasCategory(plan, essential)) {
      issues.push(
        issue(
          `MISSING_${essential.toUpperCase().replace(/\s/g, "_")}`,
          essential === "contingency" ? "blocker" : "warning",
          "budget",
          `No budget line covers "${essential}".`,
          `Add a "${essential}" line${essential === "contingency" ? " of about 5–10% of the budget" : ""}.`,
        ),
      );
    }
  }

  const contingency = plan.budget.filter(isContingency).reduce((s, l) => s + l.amount, 0);
  if (contingency > 0 && contingency < input.budget * 0.05) {
    issues.push(
      issue(
        "CONTINGENCY_LOW",
        "warning",
        "budget",
        `Contingency is ₹${contingency.toLocaleString("en-IN")}, under 5% of the budget.`,
        "Raise contingency to at least 5% of the budget.",
      ),
    );
  }

  const food = plan.budget
    .filter((l) => CATEGORY_ALIASES.food!.some((a) => matchesAlias(l.category, a)))
    .reduce((s, l) => s + l.amount, 0);
  if (food > 0 && food / input.guests < MIN_FOOD_PER_GUEST) {
    issues.push(
      issue(
        "FOOD_PER_GUEST_LOW",
        "warning",
        "budget",
        `Food works out to ₹${Math.round(food / input.guests)} per guest for ${input.guests} guests, which is unrealistically low.`,
        `Plan at least ₹${MIN_FOOD_PER_GUEST} per guest or reduce the menu to snacks and say so.`,
      ),
    );
  }

  // Schedule
  for (const item of plan.schedule) {
    if (toMinutes(item.end) <= toMinutes(item.start)) {
      issues.push(
        issue(
          "SLOT_INVALID",
          "blocker",
          "schedule",
          `"${item.title}" ends before it starts (${item.start}–${item.end}).`,
          "Give the slot an end time after its start time.",
        ),
      );
    }
    if (item.start < input.startTime || item.end > input.endTime) {
      issues.push(
        issue(
          "SLOT_OUTSIDE_WINDOW",
          "blocker",
          "schedule",
          `"${item.title}" (${item.start}–${item.end}) falls outside the event window ${input.startTime}–${input.endTime}.`,
          "Move the slot inside the event hours.",
        ),
      );
    }
  }
  for (const [a, b] of findOverlaps(plan.schedule)) {
    issues.push(
      issue(
        "SLOT_CLASH",
        "blocker",
        "schedule",
        `"${a.title}" (${a.start}–${a.end}) clashes with "${b.title}" (${b.start}–${b.end}).`,
        "Shift one slot so they do not overlap, or mark them as parallel tracks with different owners.",
      ),
    );
  }

  // Checklist
  const lead = daysUntil(input.date, today);
  if (lead < 0) {
    issues.push(issue("DATE_PAST", "blocker", "general", "The event date is in the past.", "Pick a future date."));
  } else {
    const late = plan.checklist.filter((c) => c.daysBefore > lead);
    if (late.length > 0) {
      issues.push(
        issue(
          "TASK_TOO_LATE",
          "warning",
          "checklist",
          `${late.length} task(s) should already have started (event is ${lead} day(s) away): ${late
            .slice(0, 3)
            .map((c) => `"${c.task}"`)
            .join(", ")}.`,
          "Compress these tasks to fit the remaining time and flag them as urgent.",
        ),
      );
    }
  }
  if (!plan.checklist.some((c) => c.priority === "high")) {
    issues.push(
      issue(
        "NO_PRIORITIES",
        "warning",
        "checklist",
        "No checklist task is marked high priority.",
        "Mark the critical-path tasks as high priority.",
      ),
    );
  }

  return issues;
}

export const hasBlockers = (issues: Issue[]): boolean => issues.some((i) => i.severity === "blocker");
