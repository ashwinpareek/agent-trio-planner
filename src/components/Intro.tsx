"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { APP_NAME, ARCS, CHECK } from "./Logo";

const EASE = [0.16, 1, 0.3, 1] as const;
const SEEN_KEY = "occasio-intro-seen";

/**
 * Opening sequence (after Tokri's loader): blueprint guides draw in, the ticket is
 * constructed as an outline with bezier handles, the three agents punch in, the fill
 * floods in, the name rises, then the whole mark zooms away into the page.
 * Plays once per session; click or any key skips it; skipped for reduced motion.
 */
export function Intro() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // storage unavailable: just play it
    }
    if (reduce || seen) return;
    const start = setTimeout(() => setShow(true), 0);
    const timer = setTimeout(() => setShow(false), 3500);
    const skip = () => setShow(false);
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [reduce]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="intro"
          onClick={() => setShow(false)}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          aria-hidden="true"
        >
          <motion.div className="intro-stage" exit={{ scale: 6, opacity: 0 }} transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}>
            <svg viewBox="-8 -8 80 80" className="intro-svg" width="260" height="260">
              {/* blueprint guides */}
              {[10, 32, 54].map((v, i) => (
                <motion.line key={`h${v}`} x1="-8" x2="72" y1={v} y2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              {[10, 32, 54].map((v, i) => (
                <motion.line key={`v${v}`} y1="-8" y2="72" x1={v} x2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1 + 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              <motion.circle cx="32" cy="32" r="12" className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 0.8 }} />
              {/* construction: outer ring outline with handles */}
              <motion.circle cx="32" cy="32" r="22" className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ delay: 0.5, duration: 1.3, times: [0, 0.6, 1] }} />
              {[[32, 10], [54, 32], [32, 54], [10, 32]].map(([x, y], i) => (
                <motion.rect key={i} x={x! - 1.4} y={y! - 1.4} width="2.8" height="2.8" className="handle" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ delay: 0.7 + i * 0.08, duration: 1.1, times: [0, 0.3, 1] }} />
              ))}
              {/* the three agents: arcs sweep in one after another */}
              {ARCS.map((a, i) => (
                <motion.path key={a.color} d={a.d} fill="none" stroke={a.color} strokeWidth="8" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 1.3 + i * 0.22, duration: 0.45, ease: EASE, opacity: { delay: 1.3 + i * 0.22, duration: 0.05 } }} />
              ))}
              {/* the check: one checked plan */}
              <motion.path d={CHECK} fill="none" stroke="#c6f36b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 2.05, duration: 0.4, ease: EASE, opacity: { delay: 2.05, duration: 0.05 } }} />
            </svg>
            <motion.div className="intro-word" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 2.3, duration: 0.6, ease: EASE }}>
              {APP_NAME}
            </motion.div>
            <motion.div className="intro-tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.55 }}>
              three agents · one checked plan
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
