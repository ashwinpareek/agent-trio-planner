/**
 * Shared domain schemas for the Agent Trio planner.
 * Every value that crosses a trust boundary (user input, model output)
 * is parsed with one of these Zod schemas before it is used.
 */
import { z } from "zod";

export const EVENT_TYPES = [
  "College fest",
  "Workshop",
  "Birthday party",
  "Wedding reception",
  "Conference",
  "Hackathon",
  "Corporate offsite",
  "Other",
] as const;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Text fields are trimmed and stripped of angle brackets to block markup injection. */
const safeText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/[<>]/g, ""));

export const EventInputSchema = z
  .object({
    eventType: z.enum(EVENT_TYPES),
    eventName: safeText(80).optional().default(""),
    date: z.string().regex(DATE_RE, "Use YYYY-MM-DD"),
    budget: z.number().int().min(1000, "Budget must be at least ₹1,000").max(100_000_000),
    guests: z.number().int().min(1).max(100_000),
    startTime: z.string().regex(TIME_RE).default("10:00"),
    endTime: z.string().regex(TIME_RE).default("18:00"),
    venue: safeText(120).optional().default(""),
    notes: safeText(500).optional().default(""),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export type EventInput = z.output<typeof EventInputSchema>;
export type EventInputRaw = z.input<typeof EventInputSchema>;

export const AGENTS = ["mastermind", "workhorse", "devil"] as const;
export type AgentId = (typeof AGENTS)[number];

/** Mastermind output: the work breakdown. */
export const TaskStepSchema = z.object({
  id: z.string().min(1).max(20),
  title: z.string().min(1).max(120),
  deliverable: z.enum(["schedule", "budget", "checklist"]),
  assignee: z.literal("workhorse"),
  instructions: z.string().max(400),
});
export const BreakdownSchema = z.object({
  summary: z.string().max(400),
  assumptions: z.array(z.string().max(200)).max(8),
  steps: z.array(TaskStepSchema).min(3).max(8),
});
export type Breakdown = z.infer<typeof BreakdownSchema>;

/** Workhorse output: the plan itself. */
export const ScheduleItemSchema = z.object({
  start: z.string().regex(TIME_RE),
  end: z.string().regex(TIME_RE),
  title: z.string().min(1).max(100),
  owner: z.string().max(60),
  notes: z.string().max(200).default(""),
});
export const BudgetLineSchema = z.object({
  category: z.string().min(1).max(60),
  amount: z.number().int().min(0),
  note: z.string().max(200).default(""),
});
export const ChecklistItemSchema = z.object({
  task: z.string().min(1).max(140),
  owner: z.string().max(60),
  daysBefore: z.number().int().min(0).max(365),
  priority: z.enum(["high", "medium", "low"]),
});
export const PlanSchema = z.object({
  title: z.string().min(1).max(120),
  schedule: z.array(ScheduleItemSchema).min(1).max(30),
  budget: z.array(BudgetLineSchema).min(1).max(20),
  checklist: z.array(ChecklistItemSchema).min(1).max(40),
});
export type Plan = z.infer<typeof PlanSchema>;
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export type BudgetLine = z.infer<typeof BudgetLineSchema>;
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

/** Devil's Advocate output. */
export const IssueSchema = z.object({
  code: z.string().max(40),
  severity: z.enum(["blocker", "warning"]),
  area: z.enum(["schedule", "budget", "checklist", "general"]),
  message: z.string().max(300),
  fix: z.string().max(300),
  source: z.enum(["rule", "ai"]),
});
export type Issue = z.infer<typeof IssueSchema>;

export const AiReviewSchema = z.object({
  issues: z
    .array(IssueSchema.omit({ source: true }))
    .max(8),
});

export interface ReviewRound {
  round: number;
  issues: Issue[];
  approved: boolean;
}

export interface TrioResult {
  input: EventInput;
  breakdown: Breakdown;
  plan: Plan;
  rounds: ReviewRound[];
  /** Issues that remain after the final round (warnings only when approved). */
  remaining: Issue[];
  mode: "gemini" | "offline";
  durationMs: number;
}

/** Events streamed to the browser while the trio works. */
export type TrioEvent =
  | { type: "status"; agent: AgentId; state: "thinking" | "done" | "idle"; message: string }
  | { type: "log"; agent: AgentId; message: string }
  | { type: "breakdown"; breakdown: Breakdown }
  | { type: "review"; round: ReviewRound }
  | { type: "result"; result: TrioResult }
  | { type: "error"; message: string };
