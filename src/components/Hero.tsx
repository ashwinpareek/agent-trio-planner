"use client";
import { motion, useReducedMotion } from "motion/react";
import { BlockWord } from "./BlockWord";
import { AGENT_META } from "./agentMeta";
import { AgentShape } from "./AgentShape";
import { AGENTS } from "@/lib/types";

const META: Array<[string, string]> = [
  ["(Input)", "Event type · date · budget · guests"],
  ["(Team)", "3 Gemini agents"],
  ["(Output)", "Schedule · budget split · checklist"],
  ["(Promise)", "Checked before you see it"],
];

/** Hero: block wordmark, meta bar and a three-card "how it works" strip readable at a glance. */
export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <h1 id="hero-title" className="sr-only">
        Agent Trio: an AI event planner where three agents plan, build and check your event
      </h1>
      <div className="container">
        <BlockWord word="AGENT TRIO" className="wordmark" label="Agent Trio" />
        <ul className="meta-bar" aria-label="At a glance">
          {META.map(([k, v], i) => (
            <motion.li
              key={k}
              initial={reduce ? false : { y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: reduce ? 0 : 0.5 + i * 0.07, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="t-label">{k}</span>
              <strong>{v}</strong>
            </motion.li>
          ))}
        </ul>

        <ol className="how" aria-label="How the three agents work">
          {AGENTS.map((id, i) => {
            const meta = AGENT_META[id];
            return (
              <motion.li
                key={id}
                className={`how-card how-${id}`}
                initial={reduce ? false : { y: 40 }}
                animate={{ y: 0 }}
                transition={{ delay: reduce ? 0 : 0.75 + i * 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="how-top">
                  <span className="t-label">1.{i + 1}</span>
                  <AgentShape agent={id} size={34} />
                </div>
                <h2>{meta.name}</h2>
                <p>{meta.role}</p>
                <p className="how-detail">{meta.detail}</p>
              </motion.li>
            );
          })}
          <li className="how-loop" aria-label="Devil's Advocate sends flawed drafts back to Workhorse until they pass">
            <svg viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
              <path d="M110 30 C 80 44, 40 44, 10 30" />
              <path d="M16 24 L 9 30 L 18 33" />
            </svg>
            <span>Sent back until it passes</span>
          </li>
        </ol>
      </div>
    </section>
  );
}
