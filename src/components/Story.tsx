"use client";
import { motion, useReducedMotion } from "motion/react";
import { AGENTS } from "@/lib/types";
import { AGENT_META } from "./agentMeta";
import { AgentShape } from "./AgentShape";

/** By-hand pain vs what each agent does (after Tokri's "Notebook vs Tokri" cards). */
const STORY: Record<(typeof AGENTS)[number], { pain: string; fix: string }> = {
  mastermind: {
    pain: "A to-do list scribbled the night before",
    fix: "The job split into checkable steps, each assigned",
  },
  workhorse: {
    pain: "Budget split on a calculator, timings in a chat",
    fix: "Schedule, budget split and checklist in one plan",
  },
  devil: {
    pain: "Overspend and clashes found on the day",
    fix: "Maths, clashes and risks caught, then sent back to be fixed",
  },
};

export function Story() {
  const reduce = useReducedMotion();
  return (
    <section id="how" className="container story" aria-labelledby="story-title">
      <h2 id="story-title" className="section-title">
        How the trio works
      </h2>
      <ol className="story-list">
        {AGENTS.map((id, i) => (
          <motion.li
            key={id}
            className={`story-card agent-${id}`}
            initial={reduce ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: reduce ? 0 : i * 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="story-head">
              <span className="mono">0{i + 1}</span>
              <span className="agent-badge">
                <AgentShape agent={id} size={16} />
              </span>
            </div>
            <h3>{AGENT_META[id].name}</h3>
            <p className="story-role">{AGENT_META[id].role}</p>
            <div className="compare">
              <div className="compare-row">
                <span className="mono">By hand</span>
                <s className="serif">{STORY[id].pain}</s>
              </div>
              <div className="compare-row compare-trio">
                <span className="mono">Trio</span>
                <span>
                  <span className="tick" aria-hidden="true">
                    ✓
                  </span>{" "}
                  {STORY[id].fix}
                </span>
              </div>
            </div>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
