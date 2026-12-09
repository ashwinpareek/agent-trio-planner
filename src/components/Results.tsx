"use client";
import { useMemo, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { ChecklistItem, TrioResult } from "@/lib/types";
import { budgetTotal } from "@/lib/validators";
import { formatDate, inr, leadBucket, percent } from "@/lib/format";
import { firebaseEnabled, savePlan } from "@/lib/firebase";

const TABS = ["Schedule", "Budget", "Checklist", "Review trail"] as const;
type Tab = (typeof TABS)[number];
const slug = (t: Tab) => t.toLowerCase().replace(/\s+/g, "-");
const COLORS = ["#0c0c0c", "#d7261e", "#6b6b65", "#a8a59a", "#3d3d38", "#e07a5f", "#8a8a83", "#2f2f2c"];

interface Props {
  result: TrioResult;
  shareable?: boolean;
}

/** Plain-text version of the plan for copying into WhatsApp or notes. */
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

export function Results({ result, shareable = true }: Props) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<Tab>("Schedule");
  const [done, setDone] = useState<Set<number>>(new Set());
  const [shareState, setShareState] = useState<string>("");
  const { plan, input, rounds } = result;
  const total = budgetTotal(plan);
  const fixes = rounds.filter((r) => !r.approved).reduce((n, r) => n + r.issues.filter((i) => i.severity === "blocker").length, 0);

  const groups = useMemo(() => {
    const map = new Map<string, Array<{ item: ChecklistItem; index: number }>>();
    [...plan.checklist]
      .map((item, index) => ({ item, index }))
      .sort((a, b) => b.item.daysBefore - a.item.daysBefore)
      .forEach((entry) => {
        const key = leadBucket(entry.item.daysBefore);
        map.set(key, [...(map.get(key) ?? []), entry]);
      });
    return [...map.entries()];
  }, [plan.checklist]);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.indexOf(tab);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length]!;
      setTab(next);
      document.getElementById(`tab-${slug(next)}`)?.focus();
    }
  };

  const share = async () => {
    setShareState("Saving…");
    try {
      const id = await savePlan(result);
      const url = `${window.location.origin}/plan/${id}`;
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      setShareState(`Link copied: ${url}`);
    } catch {
      setShareState("Could not save the plan right now.");
    }
  };

  const copyText = async () => {
    await navigator.clipboard?.writeText(planToText(result)).catch(() => undefined);
    setShareState("Plan copied as text.");
  };

  return (
    <motion.section
      className="card print-all"
      aria-labelledby="result-title"
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 24 }}
      style={{ display: "grid", gap: 18 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div>
          <h2 id="result-title" style={{ marginBottom: 4 }}>
            {plan.title}
          </h2>
          <div className="notice">
            {formatDate(input.date)} · {input.startTime}–{input.endTime} · {input.eventType}
            {result.mode === "offline" ? " · offline planner" : " · planned by 3 Gemini agents"}
          </div>
        </div>
        <span className="stamp stamp-approved" aria-label="Checked and approved by Devil's Advocate">
          CHECKED ✓
        </span>
      </div>

      <div className="summary-grid">
        <div className="stat">
          <div className="stat-label">Allocated</div>
          <div className="stat-value">{inr(total)}</div>
          <div className="notice">{percent(total, input.budget)}% of {inr(input.budget)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Per guest</div>
          <div className="stat-value">{inr(Math.round(total / input.guests))}</div>
          <div className="notice">{input.guests} guests</div>
        </div>
        <div className="stat">
          <div className="stat-label">Review rounds</div>
          <div className="stat-value">{rounds.length}</div>
          <div className="notice">{fixes} blocker(s) fixed</div>
        </div>
        <div className="stat">
          <div className="stat-label">Tasks</div>
          <div className="stat-value">{plan.checklist.length}</div>
          <div className="notice">{plan.checklist.filter((c) => c.priority === "high").length} high priority</div>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Plan sections">
        {TABS.map((t) => (
          <button
            key={t}
            id={`tab-${slug(t)}`}
            role="tab"
            className="tab"
            aria-selected={tab === t}
            aria-controls={`panel-${slug(t)}`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={onTabKey}
          >
            {tab === t && <motion.div layoutId="tab-bg" className="tab-bg" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
            <span>{t}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id="panel-schedule" aria-labelledby="tab-schedule" hidden={tab !== "Schedule"}>
        <ol className="timeline">
          {plan.schedule.map((s, i) => (
            <motion.li
              key={`${s.start}-${s.title}`}
              className="slot"
              initial={reduce ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: reduce ? 0 : i * 0.05 }}
            >
              <div className="slot-time">
                {s.start}–{s.end}
              </div>
              <div className="slot-body" style={{ borderLeftColor: COLORS[i % COLORS.length] }}>
                <div className="slot-title">{s.title}</div>
                <div className="slot-meta">
                  Owner: {s.owner}
                  {s.notes ? ` · ${s.notes}` : ""}
                </div>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>

      <div role="tabpanel" id="panel-budget" aria-labelledby="tab-budget" hidden={tab !== "Budget"}>
        <div className="budget-meter" role="img" aria-label={`Budget split: ${plan.budget.map((b) => `${b.category} ${percent(b.amount, input.budget)}%`).join(", ")}`}>
          {plan.budget.map((b, i) => (
            <motion.span
              key={b.category}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${percent(b.amount, input.budget)}%` }}
              transition={{ duration: 0.6, delay: reduce ? 0 : i * 0.05 }}
              style={{ background: COLORS[i % COLORS.length] }}
            />
          ))}
        </div>
        <ul className="budget-list">
          {plan.budget.map((b, i) => (
            <li key={b.category} className="budget-line">
              <span className="swatch" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true" />
              <div>
                <div>{b.category}</div>
                {b.note && <div className="budget-note">{b.note}</div>}
              </div>
              <div className="budget-amt">
                {inr(b.amount)} <span className="notice">({percent(b.amount, input.budget)}%)</span>
              </div>
            </li>
          ))}
          <li className="budget-line" style={{ borderTop: "1px solid var(--line)", paddingTop: 10 }}>
            <span />
            <strong>Total</strong>
            <strong className="budget-amt">
              {inr(total)} / {inr(input.budget)}
            </strong>
          </li>
        </ul>
      </div>

      <div role="tabpanel" id="panel-checklist" aria-labelledby="tab-checklist" hidden={tab !== "Checklist"}>
        <p className="notice" aria-live="polite">
          {done.size} of {plan.checklist.length} done
        </p>
        {groups.map(([bucket, items]) => (
          <div className="check-group" key={bucket}>
            <h3>{bucket}</h3>
            <ul className="check-list">
              {items.map(({ item, index }) => {
                const checked = done.has(index);
                const cid = `check-${index}`;
                return (
                  <li key={cid} className={`check ${checked ? "check-done" : ""}`}>
                    <input
                      id={cid}
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDone((prev) => {
                          const next = new Set(prev);
                          if (next.has(index)) next.delete(index);
                          else next.add(index);
                          return next;
                        })
                      }
                    />
                    <label htmlFor={cid}>
                      {item.task}
                      <div className="notice">
                        {item.owner} · {item.daysBefore === 0 ? "on the day" : `${item.daysBefore} day(s) before`}
                      </div>
                    </label>
                    <span className={`badge badge-${item.priority}`}>{item.priority}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div role="tabpanel" id="panel-review-trail" aria-labelledby="tab-review-trail" hidden={tab !== "Review trail"}>
        <div className="rounds">
          <div className="round">
            <div className="round-head">
              <strong>Mastermind&apos;s steps</strong>
            </div>
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {result.breakdown.steps.map((s) => (
                <li key={s.id}>
                  <strong>{s.title}</strong> <span className="notice">→ Workhorse · {s.deliverable}</span>
                </li>
              ))}
            </ol>
            {result.breakdown.assumptions.length > 0 && (
              <p className="notice" style={{ marginBottom: 0 }}>
                Assumptions: {result.breakdown.assumptions.join(" · ")}
              </p>
            )}
          </div>
          {rounds.map((r) => (
            <div className="round" key={r.round}>
              <div className="round-head">
                <strong>Devil&apos;s Advocate · draft {r.round}</strong>
                <span className={`stamp ${r.approved ? "stamp-approved" : "stamp-rejected"}`}>{r.approved ? "APPROVED" : "SENT BACK"}</span>
              </div>
              {r.issues.length === 0 ? (
                <p className="notice">No issues found.</p>
              ) : (
                <ul className="issue-list">
                  {r.issues.map((i, n) => (
                    <li key={`${i.code}-${n}`} className="issue">
                      <div>
                        <span className={`badge badge-${i.severity}`}>{i.severity}</span>{" "}
                        <span className="notice">{i.source === "rule" ? "code check" : "AI review"} · {i.area}</span>
                      </div>
                      <div>{i.message}</div>
                      <div className="issue-fix">Fix: {i.fix}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
          Print / save PDF
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={copyText}>
          Copy as text
        </button>
        {shareable && firebaseEnabled && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={share}>
            Share link
          </button>
        )}
      </div>
      <p className="notice" role="status" aria-live="polite">
        {shareState}
      </p>
    </motion.section>
  );
}
