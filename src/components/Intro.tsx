"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { APP_NAME, HOUSE, WindowAgents } from "./Logo";

const EASE = [0.16, 1, 0.3, 1] as const;
const SEEN_KEY = "occasio-intro-seen";
const { window: W, focus } = HOUSE;

/**
 * Opening sequence (after the window push in Ashwin's motion library):
 * blueprint guides draw, the venue is sketched and filled, its window lights up
 * with the three agents, the name rises, then the camera flies through the lit
 * window and the window's glow becomes the page.
 * Plays once per session; click or any key skips; skipped for reduced motion.
 */
export function Intro() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"off" | "build" | "push">("off");

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // storage unavailable: just play it
    }
    if (reduce || seen) return;
    const timers = [setTimeout(() => setPhase("build"), 0), setTimeout(() => setPhase("push"), 2900), setTimeout(() => setPhase("off"), 3900)];
    const skip = () => setPhase("off");
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, [reduce]);

  const pushing = phase === "push";

  return (
    <AnimatePresence>
      {phase !== "off" && (
        <motion.div className="intro" onClick={() => setPhase("off")} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-hidden="true">
          <motion.div
            className="intro-stage"
            animate={pushing ? { scale: 38 } : { scale: 1 }}
            transition={pushing ? { duration: 1, ease: [0.7, 0, 0.84, 0] } : { duration: 0 }}
            style={{ transformOrigin: `${((focus.x + 8) / 80) * 260}px ${((focus.y + 8) / 80) * 260}px` }}
          >
            <svg viewBox="-8 -8 80 80" className="intro-svg" width="260" height="260">
              {[7, 30, 58].map((v, i) => (
                <motion.line key={`h${v}`} x1="-8" x2="72" y1={v} y2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: pushing ? 0 : 1 }} transition={{ delay: 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              {[6, 32, 58].map((v, i) => (
                <motion.line key={`v${v}`} y1="-8" y2="72" x1={v} x2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: pushing ? 0 : 1 }} transition={{ delay: 0.12 + 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              {/* sketch the venue */}
              <motion.path d={HOUSE.roof} className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.7, ease: EASE }} />
              <motion.path d={HOUSE.body} className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.65, duration: 0.7, ease: EASE }} />
              {[[6, 30], [32, 7], [58, 30], [13, 58], [51, 58]].map(([x, y], i) => (
                <motion.rect key={i} x={x! - 1.4} y={y! - 1.4} width="2.8" height="2.8" className="handle" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ delay: 0.6 + i * 0.07, duration: 1.1, times: [0, 0.3, 1] }} />
              ))}
              {/* fill */}
              <motion.path d={HOUSE.roof} fill="#c6f36b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.35, duration: 0.3 }} />
              <motion.path d={HOUSE.body} fill="#c6f36b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.35, duration: 0.3 }} />
              {/* the window: dark, then it lights up from inside */}
              <motion.rect x={W.x} y={W.y} width={W.w} height={W.h} rx="2.5" fill="#0a0f0d" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.45, duration: 0.2 }} />
              <motion.rect
                x={W.x}
                y={W.y}
                width={W.w}
                height={W.h}
                rx="2.5"
                fill="#fff6cf"
                initial={{ opacity: 0 }}
                animate={{ opacity: pushing ? 1 : [0, 0.22, 0.12] }}
                transition={pushing ? { duration: 0.5 } : { delay: 1.7, duration: 0.8 }}
              />
              <motion.g initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.75, type: "spring", stiffness: 300, damping: 14 }}>
                <WindowAgents />
              </motion.g>
            </svg>
            <motion.div className="intro-word" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: pushing ? 0 : 1 }} transition={{ delay: pushing ? 0 : 2.05, duration: pushing ? 0.2 : 0.6, ease: EASE }}>
              {APP_NAME}
            </motion.div>
            <motion.div className="intro-tag" initial={{ opacity: 0 }} animate={{ opacity: pushing ? 0 : 1 }} transition={{ delay: pushing ? 0 : 2.3 }}>
              your event, planned and checked
            </motion.div>
          </motion.div>
          <motion.div className="intro-flash" initial={{ opacity: 0 }} animate={{ opacity: pushing ? 1 : 0 }} transition={{ delay: pushing ? 0.6 : 0, duration: 0.35 }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
