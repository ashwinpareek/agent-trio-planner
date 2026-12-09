"use client";
import { motion, useReducedMotion } from "motion/react";
import { LogoMark } from "./Logo";

const EVENTS = ["College fests", "Workshops", "Birthday parties", "Hackathons", "Wedding receptions", "Conferences", "Farewells", "Offsites"];

/** Hero (after Tokri's opening): animated mark, one-line promise, and a marquee of event types. */
export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero-inner">
        <LogoMark size={148} animated />
        <motion.h1
          id="hero-title"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          Three AI agents plan your event. <em>One of them tries to break it.</em>
        </motion.h1>
        <motion.p
          className="lede"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.85, duration: 0.6 }}
        >
          Enter the event type, date, budget and guests. Get a schedule, budget split and checklist that has already been checked
          for overspending, clashing timings and forgotten items.
        </motion.p>
        <motion.a href="#planner" className="btn btn-primary hero-cta" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
          Plan an event →
        </motion.a>
      </div>
      <div className="marquee" aria-hidden="true">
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
