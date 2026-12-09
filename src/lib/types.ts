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

/** Rejects impossible dates such as 2027-02-31 or 2027-13-10. */
function isRealDate(iso: string): boolean {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 0, (m ?? 0) - 1, d ?? 0));
  return date.getUTCFullYear() === y && date.getUTCMonth() + 1 === m && date.getUTCDate() === d;
}

/** Text fields are trimmed and stripped of angle brackets to block markup injection. */
const safeText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/[<>]/g, ""));

/**
 * Lenient string for model output: over-long text is clipped instead of rejected,
 * so one verbose field does not throw away an otherwise valid plan.
 */
const clip = (max: number) => z.string().transform((v) => v.slice(0, max));
const clipList = <T extends z.ZodTypeAny>(item: T, min: number, max: number) =>
  z
    .array(item)
    .min(min)
    .transform((list) => list.slice(0, max));

export const EventInputSchema = z
  .object({
    eventType: z.enum(EVENT_TYPES),
    eventName: safeText(80).optional().default(""),
    date: z
      .string()
      .regex(DATE_RE, "Use YYYY-MM-DD")
      .refine(isRealDate, "That date does not exist"),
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
  id: clip(20),
  title: clip(120),
  deliverable: z.enum(["schedule", "budget", "checklist"]),
  assignee: z.literal("workhorse"),
  instructions: clip(400),
});
export const BreakdownSchema = z.object({
  summary: clip(400),
  assumptions: clipList(clip(200), 0, 8),
  steps: clipList(TaskStepSchema, 3, 8),
});
export type Breakdown = z.infer<typeof BreakdownSchema>;

/** Workhorse output: the plan itself. */
/** Model times like "9:00" or "09:00:00" are normalised to "HH:MM" before validation. */
const modelTime = z
  .string()
  .transform((t) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(t.trim());
    return m ? `${m[1]!.padStart(2, "0")}:${m[2]}` : t;
  })
  .pipe(z.string().regex(TIME_RE));

export const ScheduleItemSchema = z.object({
  start: modelTime,
  end: modelTime,
  title: clip(100),
  owner: clip(60),
  notes: clip(200).default(""),
});
export const BudgetLineSchema = z.object({
  category: clip(60),
  amount: z.number().min(0).transform(Math.round),
  note: clip(200).default(""),
});
export const ChecklistItemSchema = z.object({
  task: clip(140),
  owner: clip(60),
  daysBefore: z.number().min(0).transform((n) => Math.min(365, Math.round(n))),
  priority: z.enum(["high", "medium", "low"]),
});
export const PlanSchema = z.object({
  title: clip(120),
  schedule: clipList(ScheduleItemSchema, 1, 30),
  budget: clipList(BudgetLineSchema, 1, 20),
  checklist: clipList(ChecklistItemSchema, 1, 40),
});
export type Plan = z.infer<typeof PlanSchema>;
export type Deliverable = "schedule" | "budget" | "checklist";
export const DELIVERABLES: readonly Deliverable[] = ["schedule", "budget", "checklist"];

/** Workhorse completes one deliverable per call; these are the per-step output schemas. */
export const SectionSchemas = {
  schedule: z.object({ schedule: PlanSchema.shape.schedule }),
  budget: z.object({ budget: PlanSchema.shape.budget }),
  checklist: z.object({ checklist: PlanSchema.shape.checklist }),
} as const;
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export type BudgetLine = z.infer<typeof BudgetLineSchema>;
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

/** Devil's Advocate output. */
export const IssueSchema = z.object({
  code: clip(40),
  severity: z.enum(["blocker", "warning"]),
  area: z.enum(["schedule", "budget", "checklist", "general"]),
  message: clip(300),
  fix: clip(300),
  source: z.enum(["rule", "ai"]),
});
export type Issue = z.infer<typeof IssueSchema>;

export const AiReviewSchema = z.object({
  issues: clipList(IssueSchema.omit({ source: true }), 0, 8),
});

export interface ReviewRound {
  round: number;
  issues: Issue[];
  approved: boolean;
  /** False when the Gemini risk review was unavailable and only code checks ran. */
  aiReviewed: boolean;
  /** What Workhorse changed in response to this round (empty when approved). */
  changes: string[];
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
