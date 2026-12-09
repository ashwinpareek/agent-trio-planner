"use client";
import { useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { TrioResult } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { firebaseEnabled, savePlan } from "@/lib/firebase";
import { downloadIcs, planToText } from "@/lib/planText";
import { BudgetPanel } from "./BudgetPanel";
import { CollectPanel } from "./CollectPanel";
import { Verification } from "./Verification";
import { ChecklistPanel } from "./results/ChecklistPanel";
import { ReviewTrail } from "./results/ReviewTrail";
import { SchedulePanel } from "./results/SchedulePanel";
import { SummaryStats } from "./results/SummaryStats";

export { planToText } from "@/lib/planText";

const TABS = ["Schedule", "Budget", "Checklist", "Review trail", "Collect"] as const;
type Tab = (typeof TABS)[number];
const slug = (t: Tab) => t.toLowerCase().replace(/\s+/g, "-");

interface Props {
  result: TrioResult;
  /** False on the read-only shared page. */
  shareable?: boolean;
}

/** The checked plan: header, numbers, verification report, tabbed sections and export actions. */
export function Results({ result, shareable = true }: Props) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<Tab>("Schedule");
  const [status, setStatus] = useState("");
  const { plan, input, rounds } = result;
  const approved = rounds.at(-1)?.approved ?? false;

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const step = e.key === "ArrowRight" ? 1 : TABS.length - 1;
    const next = TABS[(TABS.indexOf(tab) + step) % TABS.length]!;
    setTab(next);
    document.getElementById(`tab-${slug(next)}`)?.focus();
  };

  const share = async () => {
    setStatus("Saving…");
    try {
      const url = `${window.location.origin}/plan/${await savePlan(result)}`;
      await navigator.clipboard?.writeText(url).catch(() => undefined);
      setStatus(`Link copied: ${url}`);
    } catch {
      setStatus("Could not save the plan right now.");
    }
  };

  const exportCalendar = () => {
    downloadIcs(result);
    setStatus("Calendar file downloaded: import it into Google Calendar to get every slot and task deadline.");
  };

  const copyText = async () => {
    await navigator.clipboard?.writeText(planToText(result)).catch(() => undefined);
    setStatus("Plan copied as text.");
  };

  const panels: Record<Tab, React.ReactNode> = {
    Schedule: <SchedulePanel schedule={plan.schedule} />,
    Budget: <BudgetPanel result={result} />,
    Checklist: <ChecklistPanel checklist={plan.checklist} />,
    "Review trail": <ReviewTrail breakdown={result.breakdown} rounds={rounds} />,
    Collect: <CollectPanel result={result} />,
  };

  return (
    <motion.section
      className="card print-all results"
      aria-labelledby="result-title"
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 24 }}
    >
      <header className="results-head">
        <div>
          <h2 id="result-title">{plan.title}</h2>
          <div className="notice">
            {formatDate(input.date)} · {input.startTime}–{input.endTime} · {input.eventType}
            {result.mode === "offline" ? " · offline planner" : " · planned by 3 Gemini agents"}
          </div>
        </div>
        {approved ? (
          <span className="stamp stamp-approved" aria-label="Checked and approved by Devil's Advocate">
            CHECKED ✓
          </span>
        ) : (
          <span className="stamp stamp-rejected" aria-label="Repaired automatically; see the remaining notes">
            NEEDS ATTENTION
          </span>
        )}
      </header>

      <SummaryStats result={result} />
      <Verification result={result} />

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
            {tab === t && (
              <motion.div
                layoutId="tab-bg"
                className="tab-bg"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span>{t}</span>
          </button>
        ))}
      </div>

      {TABS.map((t) => (
        <div key={t} role="tabpanel" id={`panel-${slug(t)}`} aria-labelledby={`tab-${slug(t)}`} hidden={tab !== t}>
          {panels[t]}
        </div>
      ))}

      <div className="actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
          Print / save PDF
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={exportCalendar}>
          Add to calendar (.ics)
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
        {status}
      </p>
    </motion.section>
  );
}
