/**
 * Runs the trio: Mastermind -> Workhorse -> Devil's Advocate review loop.
 * Devil's Advocate combines deterministic rule checks with an AI review and
 * sends blockers back to Workhorse for up to MAX_ROUNDS fix rounds.
 */
import type { EventInput, Issue, Plan, ReviewRound, TrioEvent, TrioResult } from "../types";
import { hasBlockers, runRuleChecks } from "../validators";
import { repairPlan } from "../repair";
import { diffPlans } from "../diff";
import { CONFIG } from "../config";
import type { TrioAgents } from "./agents";

export const MAX_ROUNDS = CONFIG.maxReviewRounds;

type Emit = (event: TrioEvent) => void;

async function review(
  agents: TrioAgents,
  input: EventInput,
  plan: Plan,
  today: Date,
  emit: Emit,
  earlier: Issue[],
): Promise<{ issues: Issue[]; aiReviewed: boolean }> {
  const ruleIssues = runRuleChecks(input, plan, today);
  emit({
    type: "log",
    agent: "devil",
    message: `Code checks found ${ruleIssues.length} issue(s). Asking for a risk review…`,
  });
  try {
    const aiIssues = await agents.devilReview(input, plan, ruleIssues, earlier);
    return { issues: [...ruleIssues, ...aiIssues], aiReviewed: true };
  } catch {
    emit({ type: "log", agent: "devil", message: "AI risk review unavailable; this round used code checks only." });
    return { issues: ruleIssues, aiReviewed: false };
  }
}

export async function runTrio(
  input: EventInput,
  agents: TrioAgents,
  emit: Emit = () => {},
  today: Date = new Date(),
): Promise<TrioResult> {
  const started = Date.now();

  emit({ type: "status", agent: "mastermind", state: "thinking", message: "Breaking the job into steps…" });
  const breakdown = await agents.mastermind(input);
  emit({ type: "breakdown", breakdown });
  emit({
    type: "status",
    agent: "mastermind",
    state: "done",
    message: `Assigned ${breakdown.steps.length} steps to Workhorse`,
  });

  emit({ type: "status", agent: "workhorse", state: "thinking", message: "Drafting schedule, budget and checklist…" });
  const workLog = (message: string) => emit({ type: "log", agent: "workhorse", message });
  let plan = await agents.workhorse(input, breakdown, undefined, workLog);
  emit({ type: "status", agent: "workhorse", state: "done", message: "First draft ready for review" });

  const rounds: ReviewRound[] = [];
  let issues: Issue[] = [];
  const earlierAi: Issue[] = [];

  for (let round = 1; round <= MAX_ROUNDS; round++) {
    emit({ type: "status", agent: "devil", state: "thinking", message: `Reviewing draft ${round}…` });
    const checked = await review(agents, input, plan, today, emit, earlierAi);
    issues = checked.issues;
    earlierAi.push(...issues.filter((i) => i.source === "ai"));
    const approved = !hasBlockers(issues);
    const record: ReviewRound = { round, issues, approved, aiReviewed: checked.aiReviewed, changes: [] };
    rounds.push(record);
    emit({ type: "review", round: record });

    if (approved) {
      emit({
        type: "status",
        agent: "devil",
        state: "done",
        message: issues.length ? `Approved with ${issues.length} note(s)` : "Approved: no issues found",
      });
      break;
    }

    const blockers = issues.filter((i) => i.severity === "blocker");
    emit({
      type: "status",
      agent: "devil",
      state: "done",
      message: `Sent back to Workhorse: ${blockers.length} blocker(s), ${issues.length - blockers.length} note(s)`,
    });

    if (round === MAX_ROUNDS) {
      // Safety net: never hand the user a plan with broken arithmetic or clashes.
      const before = plan;
      plan = repairPlan(plan, input, today);
      record.changes = diffPlans(before, plan);
      // Final gate: arithmetic and clashes are repaired by code; AI blockers that survived
      // every round stay blockers, so the plan is marked "needs attention", never approved.
      const unresolved = issues.filter((i) => i.source === "ai" && i.severity === "blocker");
      issues = [...runRuleChecks(input, plan, today), ...unresolved];
      const final: ReviewRound = {
        round: round + 1,
        issues,
        approved: !hasBlockers(issues),
        aiReviewed: false,
        changes: [],
      };
      rounds.push(final);
      emit({ type: "review", round: final });
      emit({
        type: "log",
        agent: "devil",
        message: "Max rounds reached; applied deterministic repairs and re-checked.",
      });
      emit({
        type: "status",
        agent: "devil",
        state: "done",
        message: final.approved
          ? "Approved after final repairs"
          : `Needs attention: ${unresolved.length} unresolved risk(s)`,
      });
      break;
    }

    emit({ type: "status", agent: "workhorse", state: "thinking", message: `Fixing ${issues.length} issue(s)…` });
    const before = plan;
    try {
      plan = await agents.workhorse(input, breakdown, { previous: plan, issues }, workLog);
    } catch {
      plan = repairPlan(plan, input, today);
      emit({ type: "log", agent: "workhorse", message: "Fix request failed; applied deterministic repairs." });
    }
    record.changes = diffPlans(before, plan);
    emit({ type: "status", agent: "workhorse", state: "done", message: `Revision ${round} submitted` });
  }

  const result: TrioResult = {
    input,
    breakdown,
    plan,
    rounds,
    remaining: issues,
    mode: agents.mode,
    durationMs: Date.now() - started,
  };
  emit({ type: "result", result });
  return result;
}
