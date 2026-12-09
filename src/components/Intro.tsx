"use client";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { APP_NAME, BALLOONS, Balloon, HOUSE, KNOT, WindowAgents } from "./Logo";

const EASE = [0.16, 1, 0.3, 1] as const;
const SEEN_KEY = "occasio-intro-seen";
const { window: W } = HOUSE;

type Phase = "off" | "build" | "lift";

/** House build-up: blueprint, sketch, fill, lit window with the agents, balloons, name. */
function HouseScene({ lifting }: { lifting: boolean }) {
  return (
    <motion.div className="intro-stage" animate={lifting ? { opacity: 0, scale: 0.9, y: -30 } : { opacity: 1 }} transition={{ duration: 0.6 }}>
      <svg viewBox="-8 -30 80 98" className="intro-svg" width="260" height="318">
        {[7, 30, 58].map((v, i) => (
          <motion.line key={`h${v}`} x1="-8" x2="72" y1={v} y2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.05 * i, duration: 0.6, ease: EASE }} />
        ))}
        {[6, 32, 58].map((v, i) => (
          <motion.line key={`v${v}`} y1="-8" y2="72" x1={v} x2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.12 + 0.05 * i, duration: 0.6, ease: EASE }} />
        ))}
        <motion.path d={HOUSE.roof} className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.7, ease: EASE }} />
        <motion.path d={HOUSE.body} className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.65, duration: 0.7, ease: EASE }} />
        {[[6, 30], [32, 7], [58, 30], [13, 58], [51, 58]].map(([x, y], i) => (
          <motion.rect key={i} x={x! - 1.4} y={y! - 1.4} width="2.8" height="2.8" className="handle" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1, 1], opacity: [0, 1, 0] }} transition={{ delay: 0.6 + i * 0.07, duration: 1.1, times: [0, 0.3, 1] }} />
        ))}
        <motion.path d={HOUSE.roof} fill="#c6f36b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.35, duration: 0.3 }} />
        <motion.path d={HOUSE.body} fill="#c6f36b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.35, duration: 0.3 }} />
        <motion.rect x={W.x} y={W.y} width={W.w} height={W.h} rx="2.5" fill="#0a0f0d" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.45, duration: 0.2 }} />
        <motion.rect x={W.x} y={W.y} width={W.w} height={W.h} rx="2.5" fill="#fff6cf" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.22, 0.12] }} transition={{ delay: 1.7, duration: 0.8 }} />
        <motion.g initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.75, type: "spring", stiffness: 300, damping: 14 }}>
          <WindowAgents />
        </motion.g>
        {/* balloons inflate from the roof peak and bob */}
        {BALLOONS.map((b, i) => (
          <motion.g
            key={b.color}
            initial={{ opacity: 0, x: KNOT.x - b.cx, y: KNOT.y - b.cy, scale: 0.2 }}
            animate={{ opacity: lifting ? 0 : 1, x: 0, y: [0, -1.5, 0], scale: 1 }}
            transition={{
              opacity: { delay: lifting ? 0 : 1.55 + i * 0.12, duration: 0.3 },
              x: { type: "spring", stiffness: 120, damping: 10, delay: 1.55 + i * 0.12 },
              y: { duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 1.55 + i * 0.12 },
              scale: { type: "spring", stiffness: 200, damping: 12, delay: 1.55 + i * 0.12 },
            }}
            style={{ transformOrigin: `${b.cx}px ${b.cy + 7}px` }}
          >
            <motion.path d={`M${b.cx} ${b.cy + 7.6} Q${(b.cx + KNOT.x) / 2} ${KNOT.y - 4} ${KNOT.x} ${KNOT.y}`} stroke="#d5ddd7" strokeWidth="0.6" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.7 + i * 0.12, duration: 0.4 }} />
            <Balloon cx={b.cx} cy={b.cy} color={b.color} />
          </motion.g>
        ))}
        {[[4, -14, "#c6f36b"], [60, -20, "#9b8cff"], [10, -26, "#ffbe55"], [56, -4, "#ff6b6b"], [-2, 2, "#ffbe55"], [66, 6, "#c6f36b"]].map(([x, y, c], i) => (
          <motion.circle key={i} cx={x as number} cy={y as number} r="1.1" fill={c as string} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.9 + i * 0.06, type: "spring", stiffness: 400, damping: 10 }} />
        ))}
      </svg>
      <motion.div className="intro-word" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 2.05, duration: 0.6, ease: EASE }}>
        {APP_NAME}
      </motion.div>
      <motion.div className="intro-tag" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.3 }}>
        your event, planned and checked
      </motion.div>
    </motion.div>
  );
}

/** Balloons that hang above the rising page and lift it into view, then float away. */
function LiftBalloons({ released }: { released: boolean }) {
  return (
    <motion.div className="lift-balloons" aria-hidden="true" animate={released ? { y: -window.innerHeight, opacity: 0 } : { y: 0, opacity: 1 }} transition={released ? { duration: 1.8, ease: [0.4, 0, 0.9, 0.6] } : { duration: 0 }}>
      <svg viewBox="0 -30 64 64" width="300" height="300">
        {BALLOONS.map((b, i) => (
          <motion.g key={b.color} animate={{ y: [0, -2, 0], rotate: [0, b.tilt / 3, 0] }} transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: `${b.cx}px ${b.cy + 7}px` }}>
            <path d={`M${b.cx} ${b.cy + 7.6} Q${(b.cx + 32) / 2} 20 32 34`} stroke="#d5ddd7" strokeWidth="0.6" fill="none" />
            <Balloon cx={b.cx} cy={b.cy} color={b.color} />
          </motion.g>
        ))}
      </svg>
    </motion.div>
  );
}

/**
 * Opening sequence: the house is built, then its three balloons float up and
 * pull the web app up from below the screen; once it lands they let go and drift away.
 * Plays once per session; click or any key skips; skipped for reduced motion.
 */
export function IntroLift({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("off");
  const [released, setReleased] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // storage unavailable: just play it
    }
    if (reduce || seen) return;
    const timers = [
      setTimeout(() => setPhase("build"), 0),
      setTimeout(() => setPhase("lift"), 3100),
      setTimeout(() => setReleased(true), 6500),
      setTimeout(() => setPhase("off"), 8300),
    ];
    const skip = () => {
      timers.forEach(clearTimeout);
      setPhase("off");
    };
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, [reduce]);

  const skip = () => setPhase("off");
  const hidden = phase === "build";
  const lifting = phase === "lift";

  return (
    <>
      <AnimatePresence>
        {phase === "build" && (
          <motion.div key="intro" className="intro" onClick={skip} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} aria-hidden="true">
            <HouseScene lifting={false} />
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div
        className="lift-page"
        initial={false}
        animate={{ y: hidden ? "105vh" : 0 }}
        transition={lifting ? { duration: 3.4, ease: [0.45, 0, 0.15, 1], delay: 0.2 } : { duration: 0 }}
        onClick={lifting ? skip : undefined}
      >
        {lifting && <LiftBalloons released={released} />}
        {children}
      </motion.div>
    </>
  );
}
