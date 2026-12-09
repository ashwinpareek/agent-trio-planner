"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { APP_NAME, TICKET_PATH } from "./Logo";

const EASE = [0.16, 1, 0.3, 1] as const;
const SEEN_KEY = "tikdi-intro-seen";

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
    const timer = setTimeout(() => setShow(false), 3300);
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
              {[8, 24, 40, 56].map((v, i) => (
                <motion.line key={`h${v}`} x1="-8" x2="72" y1={v} y2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              {[8, 24, 40, 56].map((v, i) => (
                <motion.line key={`v${v}`} y1="-8" y2="72" x1={v} x2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1 + 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              <motion.circle cx="32" cy="32" r="24" className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 0.8 }} />
              {/* ticket outline construction */}
              <motion.path d={TICKET_PATH} className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.55, duration: 0.9, ease: EASE }} />
              {/* bezier handles */}
              {[
                [8, 24], [14, 32], [8, 40], [56, 24], [50, 32], [56, 40], [8, 8], [56, 8], [56, 56], [8, 56],
              ].map(([x, y], i) => (
                <motion.rect key={i} x={x! - 1.2} y={y! - 1.2} width="2.4" height="2.4" className="handle" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ delay: 0.7 + i * 0.04, duration: 1.2, times: [0, 0.3, 1] }} />
              ))}
              {/* fill */}
              <motion.path d={TICKET_PATH} fill="#c6f36b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.45, duration: 0.35 }} />
              {/* agents punch in */}
              <motion.circle cx="24" cy="24" r="5" fill="#9b8cff" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.7, type: "spring", stiffness: 380, damping: 12 }} style={{ transformOrigin: "24px 24px" }} />
              <motion.rect x="35" y="19" width="10" height="10" rx="1.8" fill="#ffbe55" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.85, type: "spring", stiffness: 380, damping: 12 }} style={{ transformOrigin: "40px 24px" }} />
              <motion.path d="M32 34 L38 45 H26 Z" fill="#ff6b6b" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 2, type: "spring", stiffness: 380, damping: 12 }} style={{ transformOrigin: "32px 40px" }} />
            </svg>
            <motion.div className="intro-word" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 2.15, duration: 0.6, ease: EASE }}>
              {APP_NAME}
            </motion.div>
            <motion.div className="intro-tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }}>
              three agents · one checked plan
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
