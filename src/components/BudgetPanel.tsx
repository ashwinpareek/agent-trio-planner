"use client";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { TrioResult } from "@/lib/types";
import { budgetTotal, runRuleChecks } from "@/lib/validators";
import { inr, percent } from "@/lib/format";
import { AgentShape } from "./AgentShape";

export const BUDGET_COLORS = ["#9b8cff", "#ffbe55", "#c6f36b", "#6cc7ff", "#ff8fa3", "#5fe3a1", "#d7a8ff", "#ffd27a"];

/**
 * Budget split with a what-if editor: change any line and Devil's Advocate's
 * code checks re-run instantly in the browser (no extra AI call).
 */
export function BudgetPanel({ result }: { result: TrioResult }) {
  const reduce = useReducedMotion();
  const { plan, input } = result;
  const [amounts, setAmounts] = useState<number[]>(() => plan.budget.map((b) => b.amount));
  const edited = amounts.some((a, i) => a !== plan.budget[i]?.amount);

  const budget = useMemo(
    () => plan.budget.map((b, i) => ({ ...b, amount: amounts[i] ?? b.amount })),
    [plan.budget, amounts],
  );
  const total = budgetTotal({ budget });
  const liveIssues = useMemo(
    () => runRuleChecks(input, { ...plan, budget }).filter((issue) => issue.area === "budget"),
    [input, plan, budget],
  );

  return (
    <div className="budget-panel">
      <div
        className="budget-meter"
        role="img"
        aria-label={`Budget split: ${budget.map((b) => `${b.category} ${percent(b.amount, input.budget)}%`).join(", ")}`}
      >
        {budget.map((b, i) => (
          <motion.span
            key={b.category}
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${Math.min(100, percent(b.amount, Math.max(total, input.budget)))}%` }}
            transition={{ duration: 0.5 }}
            style={{ background: BUDGET_COLORS[i % BUDGET_COLORS.length] }}
          />
        ))}
      </div>

      <ul className="budget-list">
        {budget.map((b, i) => (
          <li key={b.category} className="budget-line">
            <span
              className="swatch"
              style={{ background: BUDGET_COLORS[i % BUDGET_COLORS.length] }}
              aria-hidden="true"
            />
            <div>
              <label htmlFor={`amt-${i}`}>{b.category}</label>
              {b.note && <div className="budget-note">{b.note}</div>}
            </div>
            <div className="budget-input">
              <span aria-hidden="true">₹</span>
              <input
                id={`amt-${i}`}
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                value={b.amount}
                onChange={(e) =>
                  setAmounts((prev) =>
                    prev.map((a, j) => (j === i ? Math.max(0, Math.round(Number(e.target.value) || 0)) : a)),
                  )
                }
              />
              <span className="notice">{percent(b.amount, input.budget)}%</span>
            </div>
          </li>
        ))}
        <li className="budget-line budget-total">
          <span />
          <strong>Total</strong>
          <strong className={`budget-amt ${total > input.budget ? "over" : ""}`}>
            {inr(total)} / {inr(input.budget)}
          </strong>
        </li>
      </ul>

      <div className="whatif" aria-live="polite">
        <div className="whatif-head">
          <span className="agent-badge agent-devil">
            <AgentShape agent="devil" size={14} />
          </span>
          <strong>Live check</strong>
          <span className="notice">Edit any amount: Devil&apos;s Advocate re-checks instantly.</span>
          {edited && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setAmounts(plan.budget.map((b) => b.amount))}
            >
              Reset
            </button>
          )}
        </div>
        {liveIssues.length === 0 ? (
          <p className="whatif-ok">✓ Within budget, contingency and food per guest look sound.</p>
        ) : (
          <ul className="issue-list">
            {liveIssues.map((issue) => (
              <li key={issue.code} className="issue">
                <div>
                  <span className={`badge badge-${issue.severity}`}>{issue.severity}</span> {issue.message}
                </div>
                <div className="issue-fix">Fix: {issue.fix}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
