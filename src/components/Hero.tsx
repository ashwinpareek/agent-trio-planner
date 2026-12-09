"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { AGENTS } from "@/lib/types";
import { AGENT_META } from "./agentMeta";
import { AgentShape } from "./AgentShape";

const EVENTS = [
  "College fests",
  "Workshops",
  "Birthday parties",
  "Hackathons",
  "Wedding receptions",
  "Conferences",
  "Farewells",
  "Offsites",
];
const EASE = [0.16, 1, 0.3, 1] as const;

/** Preview card: what a run looks like, so the idea is clear before anyone types. */
function PreviewCard() {
  const reduce = useReducedMotion();
  const lines: Array<[string, string]> = [
    ["Assigned 3 steps", "done"],
    ["Schedule, budget, checklist", "done"],
    ["Overspend ₹4,200 → sent back", "back"],
  ];
  return (
    <motion.div
      className="preview"
      data-splash="5"
      initial={reduce ? false : { opacity: 0, y: 30, rotate: 2 }}
      animate={{ opacity: 1, y: 0, rotate: -1.5 }}
      transition={{ delay: 0.5, duration: 0.9, ease: EASE }}
      aria-hidden="true"
    >
      <div className="preview-head">
        <span className="mono">TechNova fest · 400 guests</span>
        <span className="mono preview-live">● Live</span>
      </div>
      {AGENTS.map((id, i) => (
        <motion.div
          key={id}
          className={`preview-row agent-${id}`}
          initial={reduce ? false : { opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.9 + i * 0.25, duration: 0.5 }}
        >
          <AgentShape agent={id} size={14} />
          <strong>{AGENT_META[id].name}</strong>
          <span className={lines[i]![1] === "back" ? "preview-back" : ""}>{lines[i]![0]}</span>
        </motion.div>
      ))}
      <motion.div
        className="preview-total"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
      >
        <span className="mono">Budget</span>
        <strong>₹1,50,000</strong>
        <span className="stamp stamp-approved">CHECKED ✓</span>
      </motion.div>
    </motion.div>
  );
}

/** Landing hero (after Tokri): headline left, live preview card right, marquee below. */
export function Hero() {
  const reduce = useReducedMotion();
  const rise = (d: number) => ({
    initial: reduce ? false : ({ opacity: 0, y: 18 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduce ? 0 : d, duration: 0.7, ease: EASE },
  });
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero-grid">
        <div className="hero-copy">
          <motion.p className="mono" {...rise(0.1)}>
            AI event planner · built on Gemini
          </motion.p>
          <motion.h1 id="hero-title" data-splash="1" {...rise(0.2)}>
            Three agents plan your event. <em>One of them tries to break it.</em>
          </motion.h1>
          <motion.p className="lede" data-splash="2" {...rise(0.35)}>
            Enter the event type, date, budget and guests. Get a schedule, budget split and checklist that has already
            been checked for overspending, clashing timings and forgotten items.
          </motion.p>
          <motion.div className="hero-actions" data-splash="3" {...rise(0.5)}>
            <Link href="/plan" className="btn btn-primary">
              Plan an event →
            </Link>
            <a href="#how" className="btn btn-ghost">
              See how it works
            </a>
          </motion.div>
          <motion.ul className="hero-ticks" data-splash="4" {...rise(0.65)}>
            <li>✓ Budget never over the limit</li>
            <li>✓ No clashing slots</li>
            <li>✓ Calendar export</li>
          </motion.ul>
        </div>
        <PreviewCard />
      </div>
      <div className="marquee" aria-hidden="true" data-splash="6">
        <div className="marquee-track">
          {[...EVENTS, ...EVENTS].map((e, i) => (
            <span key={i} className={i % 2 ? "m-serif" : "m-sans"}>
              {e}
              <i className={`m-dot m-dot-${i % 3}`} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
