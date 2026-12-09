import { EventInputSchema, type EventInput, type Plan, type TrioResult } from "@/lib/types";

/** Fixed "today" so date-dependent tests are deterministic. */
export const TODAY = new Date(2026, 11, 9); // 9 Dec 2026

export const input: EventInput = EventInputSchema.parse({
  eventType: "Workshop",
  eventName: "GenAI 101",
  date: "2026-12-30",
  budget: 20000,
  guests: 50,
  startTime: "10:00",
  endTime: "16:00",
});

export const goodPlan: Plan = {
  title: "GenAI 101",
  schedule: [
    { start: "10:00", end: "10:30", title: "Registration", owner: "Logistics lead", notes: "" },
    { start: "10:30", end: "12:30", title: "Session 1", owner: "Speaker", notes: "" },
    { start: "12:30", end: "13:30", title: "Lunch", owner: "Food lead", notes: "" },
    { start: "13:30", end: "16:00", title: "Session 2", owner: "Speaker", notes: "" },
  ],
  budget: [
    { category: "Venue & AV", amount: 6000, note: "" },
    { category: "Food & refreshments", amount: 7000, note: "" },
    { category: "Material & kits", amount: 3500, note: "" },
    { category: "Speaker honorarium", amount: 2000, note: "" },
    { category: "Contingency", amount: 1500, note: "" },
  ],
  checklist: [
    { task: "Book venue", owner: "Logistics lead", daysBefore: 14, priority: "high" },
    { task: "Confirm caterer", owner: "Food lead", daysBefore: 7, priority: "medium" },
  ],
};

export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** A finished Gemini run with one fixed blocker, for component tests. */
export const reviewedResult: TrioResult = {
  input,
  breakdown: {
    summary: "s",
    assumptions: ["Venue booked"],
    steps: [{ id: "S1", title: "Draft schedule", deliverable: "schedule", assignee: "workhorse", instructions: "" }],
  },
  plan: goodPlan,
  rounds: [
    {
      round: 1,
      approved: false,
      issues: [
        {
          code: "BUDGET_OVER",
          severity: "blocker",
          area: "budget",
          message: "Over by ₹500",
          fix: "Trim decor",
          source: "rule",
        },
      ],
      aiReviewed: true,
      changes: ["Budget: Decor ₹5,000 → ₹4,500"],
    },
    { round: 2, approved: true, issues: [], aiReviewed: true, changes: [] },
  ],
  remaining: [],
  mode: "gemini",
  durationMs: 1200,
};
