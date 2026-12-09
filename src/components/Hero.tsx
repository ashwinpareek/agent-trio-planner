"use client";
import { motion, useReducedMotion } from "motion/react";
import { AGENTS } from "@/lib/types";
import { AGENT_META } from "./agentMeta";
import { AgentShape } from "./AgentShape";

/** Compact hero: the promise in one line, then the three agents as a readable flow. */
export function Hero() {
  const reduce = useReducedMotion();
  const rise = (i: number) => ({
    initial: reduce ? false : ({ opacity: 0, y: 14 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduce ? 0 : 0.08 * i, duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  });
  return (
    <section className="container hero" aria-labelledby="hero-title">
      <motion.p className="eyebrow" {...rise(0)}>
        AI event planner
      </motion.p>
      <motion.h1 id="hero-title" {...rise(1)}>
        One plans. One builds. <span className="accent">One checks it.</span>
      </motion.h1>
      <motion.p className="lede" {...rise(2)}>
        Enter the event type, date, budget and guests. Three agents turn it into a schedule, budget split and checklist that has
        been checked for mistakes before you see it.
      </motion.p>
      <motion.ol className="flow" aria-label="How the three agents work" {...rise(3)}>
        {AGENTS.map((id, i) => (
          <li key={id} className={`flow-step flow-${id}`}>
            <span className="flow-icon">
              <AgentShape agent={id} size={18} />
            </span>
            <span>
              <strong>{AGENT_META[id].name}</strong>
              <small>{AGENT_META[id].role}</small>
            </span>
            {i < 2 && <span className="flow-arrow" aria-hidden="true">→</span>}
          </li>
        ))}
        <li className="flow-back">↺ Sends work back until it passes</li>
      </motion.ol>
    </section>
  );
}
