"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AGENT_CELLS, APP_NAME, CAL, CHECK_CELL, CLOCK, CalendarBody, CellMark, GRID, cellPos, checkPath } from "./Logo";

const EASE = [0.16, 1, 0.3, 1] as const;
const SEEN_KEY = "occasio-intro-seen";
const VIEW = { x: -6, y: -6, size: 76 };
const PX = 280;
const toPx = (v: number, origin: number) => ((v - origin) / VIEW.size) * PX;

/**
 * Opening sequence: binder rings drop, the planner page is drawn, the days fill in,
 * the three agents mark their days, a day gets checked and the clock sweeps.
 * Then the camera zooms into the checked day, which opens up into the app.
 * Plays once per session; click or any key skips; skipped for reduced motion.
 */
export function Intro() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"off" | "build" | "zoom">("off");

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // storage unavailable: just play it
    }
    if (reduce || seen) return;
    const timers = [setTimeout(() => setPhase("build"), 0), setTimeout(() => setPhase("zoom"), 3300), setTimeout(() => setPhase("off"), 4700)];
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

  const zooming = phase === "zoom";
  const target = cellPos(CHECK_CELL.col, CHECK_CELL.row);
  const origin = `${toPx(target.x + GRID.cell / 2, VIEW.x)}px ${toPx(target.y + GRID.cell / 2, VIEW.y)}px`;
  const cells: Array<{ col: number; row: number }> = [];
  for (let row = 0; row < GRID.rows; row++) for (let col = 0; col < GRID.cols; col++) cells.push({ col, row });

  return (
    <AnimatePresence>
      {phase !== "off" && (
        <motion.div className="intro" onClick={() => setPhase("off")} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} aria-hidden="true">
          <motion.div
            className="intro-stage"
            animate={zooming ? { scale: 60 } : { scale: 1 }}
            transition={zooming ? { duration: 1.2, ease: [0.65, 0, 0.35, 1] } : { duration: 0 }}
            style={{ transformOrigin: origin }}
          >
            <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.size} ${VIEW.size}`} className="intro-svg" width={PX} height={PX}>
              {/* blueprint guides */}
              {[CAL.y, CAL.y + CAL.header, CAL.y + CAL.h].map((v, i) => (
                <motion.line key={`h${v}`} x1={VIEW.x} x2={VIEW.x + VIEW.size} y1={v} y2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: zooming ? 0 : 1 }} transition={{ delay: 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              {[CAL.x, CAL.x + CAL.w].map((v, i) => (
                <motion.line key={`v${v}`} y1={VIEW.y} y2={VIEW.y + VIEW.size} x1={v} x2={v} className="guide" initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: zooming ? 0 : 1 }} transition={{ delay: 0.15 + 0.05 * i, duration: 0.6, ease: EASE }} />
              ))}
              {/* the page outline is drawn, then filled */}
              <motion.rect x={CAL.x} y={CAL.y} width={CAL.w} height={CAL.h} rx="7" className="outline" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.8, ease: EASE }} />
              <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 0.3 }}>
                <CalendarBody />
              </motion.g>
              {/* days fill in one by one */}
              {cells.map(({ col, row }, i) => {
                const { x, y } = cellPos(col, row);
                const checked = col === CHECK_CELL.col && row === CHECK_CELL.row;
                return (
                  <motion.rect
                    key={`${col}-${row}`}
                    x={x}
                    y={y}
                    width={GRID.cell}
                    height={GRID.cell}
                    rx="1.8"
                    fill={checked ? "#0a0f0d" : "#e6f8c4"}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1.15 + i * 0.045, type: "spring", stiffness: 420, damping: 18 }}
                    style={{ transformOrigin: `${x + GRID.cell / 2}px ${y + GRID.cell / 2}px` }}
                  />
                );
              })}
              {/* the three agents mark their days */}
              {AGENT_CELLS.map((c, i) => (
                <motion.g key={c.color} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.8 + i * 0.15, type: "spring", stiffness: 380, damping: 11 }} style={{ transformOrigin: `${cellPos(c.col, c.row).x + GRID.cell / 2}px ${cellPos(c.col, c.row).y + GRID.cell / 2}px` }}>
                  <CellMark {...c} />
                </motion.g>
              ))}
              {/* one day gets checked */}
              <motion.path d={checkPath()} fill="none" stroke="#c6f36b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 2.35, duration: 0.35, opacity: { delay: 2.35, duration: 0.05 } }} />
              {/* binder rings drop in */}
              {[20, 44].map((rx, i) => (
                <motion.rect key={rx} x={rx - 2} y={CAL.y - 5} width="4" height="10" rx="2" fill="#eef3ee" stroke="#0a0f0d" strokeWidth="1.2" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.05 + i * 0.1, type: "spring", stiffness: 300, damping: 12 }} />
              ))}
              {/* the clock pops in and its hand sweeps */}
              <motion.g initial={{ scale: 0 }} animate={{ scale: zooming ? 0 : 1 }} transition={{ delay: zooming ? 0 : 2.5, type: "spring", stiffness: 300, damping: 14 }} style={{ transformOrigin: `${CLOCK.cx}px ${CLOCK.cy}px` }}>
                <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r + 2} fill="#0a0f0d" />
                <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r} fill="#c6f36b" />
                <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r - 2.2} fill="#0a0f0d" />
                <motion.line x1={CLOCK.cx} y1={CLOCK.cy} x2={CLOCK.cx} y2={CLOCK.cy - 5.5} stroke="#c6f36b" strokeWidth="1.6" strokeLinecap="round" initial={{ rotate: -270 }} animate={{ rotate: 0 }} transition={{ delay: 2.6, duration: 0.9, ease: EASE }} style={{ transformOrigin: `${CLOCK.cx}px ${CLOCK.cy}px` }} />
                <line x1={CLOCK.cx} y1={CLOCK.cy} x2={CLOCK.cx + 4} y2={CLOCK.cy + 2.4} stroke="#ff6b6b" strokeWidth="1.2" strokeLinecap="round" />
                <circle cx={CLOCK.cx} cy={CLOCK.cy} r="1.1" fill="#c6f36b" />
              </motion.g>
            </svg>
            <motion.div className="intro-word" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: zooming ? 0 : 1 }} transition={{ delay: zooming ? 0 : 2.4, duration: zooming ? 0.2 : 0.6, ease: EASE }}>
              {APP_NAME}
            </motion.div>
            <motion.div className="intro-tag" initial={{ opacity: 0 }} animate={{ opacity: zooming ? 0 : 1 }} transition={{ delay: zooming ? 0 : 2.7 }}>
              your event, planned and checked
            </motion.div>
          </motion.div>
          <motion.div className="intro-flash" initial={{ opacity: 0 }} animate={{ opacity: zooming ? 1 : 0 }} transition={{ delay: zooming ? 0.85 : 0, duration: 0.35 }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
