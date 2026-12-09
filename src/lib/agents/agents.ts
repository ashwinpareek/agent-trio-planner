/**
 * The three agents behind one interface, with two implementations:
 * - Gemini-backed agents (production)
 * - Offline agents (deterministic; used when no API key is set or Gemini is unavailable)
 */
import type { z } from "zod";
import {
  AiReviewSchema,
  BreakdownSchema,
  DELIVERABLES,
  PlanSchema,
  SectionSchemas,
  type Breakdown,
  type EventInput,
  type Issue,
  type Plan,
} from "../types";
import { daysUntil } from "../validators";
import { fromMinutes, repairPlan } from "../repair";
import type { LlmClient } from "./gemini";
import {
  DEVIL_SYSTEM,
  MASTERMIND_SYSTEM,
  WORKHORSE_SYSTEM,
  devilPrompt,
  mastermindPrompt,
  sectionsFor,
  workhorseStepPrompt,
} from "./prompts";

export interface Feedback {
  previous: Plan;
  issues: Issue[];
}

export interface TrioAgents {
  mode: "gemini" | "offline";
  mastermind(input: EventInput): Promise<Breakdown>;
  /** Completes each assigned step; on a fix round only the sections with issues are redone. */
  workhorse(
    input: EventInput,
    breakdown: Breakdown,
    feedback?: Feedback,
    log?: (message: string) => void,
  ): Promise<Plan>;
  /** AI review on top of rule checks; returns extra issues only. */
  devilReview(input: EventInput, plan: Plan, ruleIssues: Issue[], earlier?: Issue[]): Promise<Issue[]>;
}

export const planTitle = (input: EventInput): string => input.eventName || `${input.eventType} plan`;

export function createGeminiAgents(llm: LlmClient, today: Date = new Date()): TrioAgents {
  return {
    mode: "gemini",
    mastermind: (input) =>
      llm.generate({
        system: MASTERMIND_SYSTEM,
        prompt: mastermindPrompt(input, today),
        schema: BreakdownSchema,
        temperature: 0.3,
      }),
    workhorse: async (input, breakdown, feedback, log = () => {}) => {
      const todo = feedback ? sectionsFor(feedback.issues) : [...DELIVERABLES];
      const sections = await Promise.all(
        todo.map(async (deliverable) => {
          log(`${feedback ? "Fixing" : "Working on"} the ${deliverable}…`);
          const part = await llm.generate({
            system: WORKHORSE_SYSTEM,
            prompt: workhorseStepPrompt(
              input,
              breakdown,
              deliverable,
              feedback && {
                previous: feedback.previous,
                issues: feedback.issues.filter((i) => sectionsFor([i])[0] === deliverable),
              },
              today,
            ),
            schema: SectionSchemas[deliverable] as z.ZodType<Partial<Plan>>,
            temperature: feedback ? 0.2 : 0.5,
          });
          log(`${deliverable[0]!.toUpperCase()}${deliverable.slice(1)} ${feedback ? "fixed" : "done"}.`);
          return part;
        }),
      );
      const base: Plan = feedback?.previous ?? { title: planTitle(input), schedule: [], budget: [], checklist: [] };
      return PlanSchema.parse(Object.assign({}, base, ...sections));
    },
    devilReview: async (input, plan, ruleIssues, earlier = []) => {
      const review = await llm.generate({
        system: DEVIL_SYSTEM,
        prompt: devilPrompt(input, plan, ruleIssues, today, earlier),
        schema: AiReviewSchema,
        temperature: 0.2,
      });
      return review.issues.map((i) => ({ ...i, source: "ai" as const }));
    },
  };
}

/** Budget split ratios per event type (must sum to <= 0.93; 7% is contingency). */
const SPLITS: Record<string, Array<[string, number, string]>> = {
  "Birthday party": [
    ["Food & cake", 0.42, "Snacks, main course and cake"],
    ["Venue", 0.2, "Hall or home setup"],
    ["Decor", 0.14, "Balloons, theme props, lighting"],
    ["Entertainment", 0.1, "Music or games"],
    ["Return gifts", 0.07, "Small favours for guests"],
  ],
  Workshop: [
    ["Venue & AV", 0.3, "Room, projector, mic"],
    ["Food & refreshments", 0.3, "Tea breaks and lunch"],
    ["Material & kits", 0.18, "Handouts, stationery, printing"],
    ["Speaker honorarium", 0.15, "Speaker fee and travel"],
  ],
  "College fest": [
    ["Venue & stage", 0.25, "Stage, seating, permissions"],
    ["Sound & lighting", 0.18, "PA system, DJ, lights"],
    ["Food stalls", 0.2, "Food for volunteers and guests"],
    ["Security & first aid", 0.1, "Guards, first-aid desk, power backup"],
    ["Prizes & certificates", 0.12, "Competition prizes"],
    ["Marketing", 0.08, "Posters, social media, printing"],
  ],
  default: [
    ["Venue", 0.3, "Booking and setup"],
    ["Food & catering", 0.33, "Meals and refreshments"],
    ["Decor & AV", 0.15, "Decor, sound, projector"],
    ["Logistics", 0.08, "Transport, printing, supplies"],
    ["Staff & volunteers", 0.07, "Help on the day"],
  ],
};

function offlineDraft(input: EventInput, today: Date): Plan {
  const split = SPLITS[input.eventType] ?? SPLITS.default!;
  const budget = split.map(([category, ratio, note]) => ({ category, amount: Math.floor(input.budget * ratio), note }));
  budget.push({ category: "Contingency", amount: Math.floor(input.budget * 0.07), note: "Buffer for surprises" });

  const lead = Math.max(0, daysUntil(input.date, today));
  const d = (days: number) => Math.min(days, lead);
  const [sh, sm] = input.startTime.split(":").map(Number);
  const start = (sh ?? 10) * 60 + (sm ?? 0);
  const [eh, em] = input.endTime.split(":").map(Number);
  const end = (eh ?? 18) * 60 + (em ?? 0);
  const span = end - start;
  const segments: Array<[string, string, number]> = [
    ["Setup & registration", "Logistics lead", 0.15],
    ["Opening / welcome", "Host", 0.1],
    [input.eventType === "Workshop" ? "Session 1" : "Main programme", "Programme lead", 0.3],
    ["Food break", "Food lead", 0.15],
    [input.eventType === "Workshop" ? "Session 2 & Q&A" : "Activities & engagement", "Programme lead", 0.2],
    ["Closing & cleanup", "Logistics lead", 0.1],
  ];
  let cursor = start;
  const schedule = segments
    .map(([title, owner, share]) => {
      const s = cursor;
      // Round slot boundaries to 15 minutes so the run-of-show reads naturally.
      cursor = Math.min(end, Math.max(s + 15, Math.round((cursor + span * share) / 15) * 15));
      return { start: fromMinutes(s), end: fromMinutes(cursor), title, owner, notes: "" };
    })
    .filter((slot) => slot.start < slot.end);
  const last = schedule.at(-1);
  if (last) last.end = fromMinutes(end);

  const checklist: Plan["checklist"] = [
    { task: "Confirm venue booking and permissions", owner: "Logistics lead", daysBefore: d(21), priority: "high" },
    {
      task: `Finalise guest list for ${input.guests} people and send invites`,
      owner: "Host",
      daysBefore: d(14),
      priority: "high",
    },
    { task: "Book caterer and confirm per-head menu", owner: "Food lead", daysBefore: d(10), priority: "high" },
    { task: "Arrange decor, sound and power backup", owner: "Logistics lead", daysBefore: d(5), priority: "medium" },
    { task: "Share run-of-show with volunteers", owner: "Programme lead", daysBefore: d(2), priority: "medium" },
    {
      task: "Set up first-aid kit and emergency contacts",
      owner: "Logistics lead",
      daysBefore: d(1),
      priority: "high",
    },
    { task: "Settle vendor payments and collect receipts", owner: "Host", daysBefore: 0, priority: "low" },
  ];

  return {
    title: planTitle(input),
    schedule,
    budget,
    checklist,
  };
}

export function createOfflineAgents(today: Date = new Date()): TrioAgents {
  return {
    mode: "offline",
    mastermind: async (input) => ({
      summary: `Plan a ${input.eventType.toLowerCase()} for ${input.guests} guests on ${input.date} within ₹${input.budget.toLocaleString("en-IN")}.`,
      assumptions: [
        input.venue ? `Venue: ${input.venue}` : "Venue not yet booked",
        "Prices are typical Indian market rates",
      ],
      steps: [
        {
          id: "S1",
          title: "Draft the run-of-show",
          deliverable: "schedule",
          assignee: "workhorse",
          instructions: `Fit all slots between ${input.startTime} and ${input.endTime} without overlap.`,
        },
        {
          id: "S2",
          title: "Split the budget",
          deliverable: "budget",
          assignee: "workhorse",
          instructions: `Stay within ₹${input.budget} and keep 5–10% contingency.`,
        },
        {
          id: "S3",
          title: "Build the preparation checklist",
          deliverable: "checklist",
          assignee: "workhorse",
          instructions: `Order tasks backwards from ${input.date} with owners and priorities.`,
        },
      ],
    }),
    workhorse: async (input, _breakdown, feedback) =>
      feedback ? repairPlan(feedback.previous, input, today) : offlineDraft(input, today),
    devilReview: async () => [],
  };
}
