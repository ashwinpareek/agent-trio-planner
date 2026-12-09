"use client";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useTransform } from "motion/react";
import {
  AGENT_CELLS,
  APP_NAME,
  CAL,
  CHECK_CELL,
  CLOCK,
  CalendarBody,
  CellMark,
  GRID,
  cellPos,
  checkPath,
} from "./Logo";

const EASE = [0.16, 1, 0.3, 1] as const;
/** Gentle overshoot for pops (smoother than a spring on SVG). */
const BACK = [0.34, 1.4, 0.64, 1] as const;
/** Scale SVG parts around their own centre (consistent across browsers). */
const CENTER = { transformBox: "fill-box", transformOrigin: "center" } as const;
const checkCell = cellPos(CHECK_CELL.col, CHECK_CELL.row);
const VIEW = { x: -6, y: -6, size: 76 };
const PX = 280;
/** Timeline in seconds: a slow, Tokri-style construction, then the clock reveal. */
const T = {
  guides: 0,
  outline: 0.4,
  fill: 1.2,
  rings: 1.35,
  cells: 1.55,
  agents: 2.4,
  check: 2.95,
  clock: 3.2,
  hand: 3.4,
  word: 3.55,
  tag: 3.8,
  reveal: 4.5,
};

/**
 * Calendar build + clock reveal: the planner page is constructed piece by piece
 * (guides, outline, fill, rings, days, agents, check, clock); when the clock hand
 * completes its sweep, a circle opens from the clock face and reveals the page,
 * while the page blocks fade up one after another.
 */
export function CalendarIntro({ onDone }: { onDone: () => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const radius = useMotionValue(0);
  const cx = useMotionValue(50);
  const cy = useMotionValue(50);
  const mask = useMotionTemplate`radial-gradient(circle at ${cx}px ${cy}px, transparent ${radius}px, #000 calc(${radius}px + 1px))`;
  const [opening, setOpening] = useState(false);
  // The clock face grows with the opening: its lime rim frames the hole.
  const RIM = 14;
  const rimLeft = useTransform(() => cx.get() - radius.get() - RIM);
  const rimTop = useTransform(() => cy.get() - radius.get() - RIM);
  const rimSize = useTransform(() => 2 * (radius.get() + RIM));

  useEffect(() => {
    cx.set(window.innerWidth / 2);
    cy.set(window.innerHeight / 2);
    const start = setTimeout(() => {
      const r = svgRef.current?.getBoundingClientRect();
      if (r) {
        cx.set(r.left + ((CLOCK.cx - VIEW.x) / VIEW.size) * r.width);
        cy.set(r.top + ((CLOCK.cy - VIEW.y) / VIEW.size) * r.height);
      }
      setOpening(true);
      document.documentElement.classList.add("splash-stagger");
      const far =
        Math.hypot(
          Math.max(cx.get(), window.innerWidth - cx.get()),
          Math.max(cy.get(), window.innerHeight - cy.get()),
        ) + 20;
      const startRadius = ((CLOCK.r - 2.2) / VIEW.size) * (r?.width ?? PX);
      radius.set(startRadius);
      animate(radius, far, { duration: 1.3, ease: [0.7, 0, 0.3, 1] }).then(onDone);
    }, T.reveal * 1000);
    // Un-hide the page just before the clock opens, so the reveal shows it fully faded in.
    const unhold = setTimeout(() => document.documentElement.classList.remove("splash-hold"), T.reveal * 1000 - 550);
    // Keyboard users can skip the intro with Escape.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(start);
      clearTimeout(unhold);
      window.removeEventListener("keydown", onKey);
    };
  }, [cx, cy, radius, onDone]);

  const cells: Array<{ col: number; row: number }> = [];
  for (let row = 0; row < GRID.rows; row++) for (let col = 0; col < GRID.cols; col++) cells.push({ col, row });

  return (
    <>
      <button type="button" className="splash-skip" onClick={onDone}>
        Skip intro
      </button>
      <div className="clock-layer" aria-hidden="true">
        {opening && (
          <>
            <motion.span
              className="clock-rim"
              style={{ left: rimLeft, top: rimTop, width: rimSize, height: rimSize, borderWidth: RIM }}
            />
          </>
        )}
      </div>
      <motion.div
        className="splash"
        aria-hidden="true"
        onClick={onDone}
        style={{ WebkitMaskImage: mask, maskImage: mask }}
      >
        <div className="splash-bg" />
        <motion.div
          className="intro-stage splash-center"
          style={{ willChange: "opacity" }}
          animate={opening ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: opening ? 0.35 : 0 }}
        >
          <svg
            ref={svgRef}
            viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.size} ${VIEW.size}`}
            className="intro-svg"
            width={PX}
            height={PX}
          >
            {[CAL.y, CAL.y + CAL.header, CAL.y + CAL.h].map((v, i) => (
              <motion.line
                key={`h${v}`}
                x1={VIEW.x}
                x2={VIEW.x + VIEW.size}
                y1={v}
                y2={v}
                className="guide"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: T.guides + 0.08 * i, duration: 0.8, ease: EASE }}
              />
            ))}
            {[CAL.x, CAL.x + CAL.w, GRID.x, CLOCK.cx].map((v, i) => (
              <motion.line
                key={`v${v}`}
                y1={VIEW.y}
                y2={VIEW.y + VIEW.size}
                x1={v}
                x2={v}
                className="guide"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: T.guides + 0.2 + 0.08 * i, duration: 0.8, ease: EASE }}
              />
            ))}
            <motion.rect
              x={CAL.x}
              y={CAL.y}
              width={CAL.w}
              height={CAL.h}
              rx="7"
              className="outline"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: T.outline, duration: 1, ease: EASE }}
            />
            {[
              [CAL.x, CAL.y],
              [CAL.x + CAL.w, CAL.y],
              [CAL.x, CAL.y + CAL.h],
              [CAL.x + CAL.w, CAL.y + CAL.h],
            ].map(([x, y], i) => (
              <motion.rect
                key={i}
                x={x! - 1.3}
                y={y! - 1.3}
                width="2.6"
                height="2.6"
                className="handle"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1, 1], opacity: [0, 1, 0] }}
                transition={{ delay: T.outline + 0.2 + i * 0.1, duration: 1.3, times: [0, 0.3, 1] }}
              />
            ))}
            <motion.g
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: T.fill, duration: 0.5, ease: "easeOut" }}
            >
              <CalendarBody rings={false} />
            </motion.g>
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
                  transition={{ delay: T.cells + i * 0.06, duration: 0.45, ease: EASE }}
                  style={CENTER}
                />
              );
            })}
            {AGENT_CELLS.map((c, i) => {
              return (
                <motion.g
                  key={c.color}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: T.agents + i * 0.18, duration: 0.5, ease: BACK }}
                  style={CENTER}
                >
                  <CellMark {...c} />
                </motion.g>
              );
            })}
            <defs>
              <clipPath id="check-wipe">
                <motion.rect
                  x={checkCell.x}
                  y={checkCell.y}
                  height={GRID.cell}
                  initial={{ width: 0 }}
                  animate={{ width: GRID.cell }}
                  transition={{ delay: T.check, duration: 0.4, ease: EASE }}
                />
              </clipPath>
            </defs>
            <path
              d={checkPath()}
              fill="none"
              stroke="#c6f36b"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              clipPath="url(#check-wipe)"
            />
            {[20, 44].map((rx, i) => (
              <motion.rect
                key={rx}
                x={rx - 2}
                y={CAL.y - 5}
                width="4"
                height="10"
                rx="2"
                fill="#eef3ee"
                stroke="#0a0f0d"
                strokeWidth="1.2"
                initial={{ y: -14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: T.rings + i * 0.1, duration: 0.55, ease: EASE }}
              />
            ))}
            <motion.g
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: opening ? 1.15 : 1, opacity: 1 }}
              transition={opening ? { duration: 0.3, ease: EASE } : { delay: T.clock, duration: 0.5, ease: BACK }}
              style={CENTER}
            >
              <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r + 2} fill="#0a0f0d" />
              <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r} fill="#c6f36b" />
              <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r - 2.2} fill="#0a0f0d" />
              <motion.line
                x1={CLOCK.cx}
                y1={CLOCK.cy}
                x2={CLOCK.cx}
                y2={CLOCK.cy - 5.5}
                stroke="#c6f36b"
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={{ rotate: -360 }}
                animate={{ rotate: 0 }}
                transition={{ delay: T.hand, duration: 1, ease: [0.45, 0, 0.2, 1] }}
                style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
              />
              <line
                x1={CLOCK.cx}
                y1={CLOCK.cy}
                x2={CLOCK.cx + 4}
                y2={CLOCK.cy + 2.4}
                stroke="#ff6b6b"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx={CLOCK.cx} cy={CLOCK.cy} r="1.1" fill="#c6f36b" />
            </motion.g>
          </svg>
          <motion.div
            className="intro-word"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: T.word, duration: 0.7, ease: EASE }}
          >
            {APP_NAME}
          </motion.div>
          <motion.div
            className="intro-tag"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: T.tag }}
          >
            your event, planned and checked
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  );
}
