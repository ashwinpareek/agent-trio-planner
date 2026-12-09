"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { APP_NAME } from "./Logo";
import { CircleSplash } from "./CircleSplash";

const SEEN_KEY = "occasio-intro-seen";
/** Six day squares, coloured like the logo: lime days plus the three agents. */
const SQUARES = ["#c6f36b", "#9b8cff", "#ffbe55", "#ff6b6b", "#c6f36b", "#e6f8c4"];
const SIZE = 46;
const GAP = 12;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

type Phase = "off" | "splash" | "morph" | "fade" | "circle";

/** Grid position of square i (3 × 2 calendar grid centred in the viewport). */
function gridBox(i: number): Box {
  const col = i % 3;
  const row = Math.floor(i / 3);
  const w = 3 * SIZE + 2 * GAP;
  const left = window.innerWidth / 2 - w / 2 + col * (SIZE + GAP);
  const top = window.innerHeight / 2 - (2 * SIZE + GAP) / 2 - 30 + row * (SIZE + GAP);
  return { left, top, width: SIZE, height: SIZE };
}

/** The six page blocks the squares grow into, marked with data-splash="1".."6". */
function targetBoxes(): Box[] {
  return Array.from({ length: SQUARES.length }, (_, i) => {
    const el = document.querySelector<HTMLElement>(`[data-splash="${i + 1}"]`);
    if (!el) return gridBox(i);
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  });
}

/**
 * Splash to page: six calendar squares sit above the name for ~2 s, then each
 * square moves and grows into one block of the page while the splash background
 * fades out; the real content then fades in where the squares landed.
 * First load only; a plain fade when reduced motion is on.
 */
export function Intro() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("off");
  const [boxes, setBoxes] = useState<Box[]>([]);

  useLayoutEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // storage unavailable: just play it
    }
    // Default: calendar build + clock reveal. ?intro=squares or ?intro=circle replays a variant.
    const requested = new URLSearchParams(window.location.search).get("intro");
    if (seen && !requested) return;
    document.documentElement.classList.add("splash-hold");
    const start = setTimeout(() => {
      setBoxes(SQUARES.map((_, i) => gridBox(i)));
      setPhase(requested !== "squares" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "circle" : "splash");
    }, 0);
    return () => clearTimeout(start);
  }, []);

  useEffect(() => {
    if (phase === "off") {
      // Only release after a splash actually ran (the first render is also "off").
      if (boxes.length > 0) document.documentElement.classList.remove("splash-hold");
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (phase === "splash") {
      timers.push(
        setTimeout(() => {
          if (reduce) return setPhase("fade");
          setBoxes(targetBoxes());
          setPhase("morph");
        }, reduce ? 900 : 2000),
      );
    }
    if (phase === "morph") {
      timers.push(setTimeout(() => document.documentElement.classList.remove("splash-hold"), 950));
      timers.push(setTimeout(() => setPhase("off"), 1500));
    }
    if (phase === "fade") timers.push(setTimeout(() => setPhase("off"), 0));
    if (phase === "circle") return;
    const skip = () => setPhase("off");
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, [phase, reduce, boxes.length]);

  const morphing = phase === "morph";

  if (phase === "circle") return <CircleSplash onDone={() => setPhase("off")} />;

  return (
    <AnimatePresence>
      {phase !== "off" && phase !== "fade" && (
        <motion.div className="splash" aria-hidden="true" onClick={() => setPhase("off")} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0.4 : 0.45 }}>
          <motion.div className="splash-bg" animate={{ opacity: morphing ? 0 : 1 }} transition={{ duration: 0.9, ease: "easeInOut" }} />
          {boxes.map((b, i) => (
            <motion.span
              key={i}
              className="splash-square"
              initial={reduce ? false : { scale: 0, left: b.left, top: b.top, width: b.width, height: b.height }}
              animate={{ scale: 1, left: b.left, top: b.top, width: b.width, height: b.height, borderRadius: morphing ? 16 : 10, opacity: morphing ? [1, 1, 0.12] : 1 }}
              transition={
                morphing
                  ? { duration: 1.05, ease: [0.65, 0, 0.35, 1], delay: i * 0.03, opacity: { duration: 1.2, times: [0, 0.7, 1] } }
                  : { scale: { delay: 0.1 + i * 0.07, type: "spring", stiffness: 380, damping: 16 }, duration: 0 }
              }
              style={{ background: SQUARES[i] }}
            />
          ))}
          <motion.div className="splash-word" initial={{ opacity: 0, y: 12 }} animate={{ opacity: morphing ? 0 : 1, y: 0 }} transition={{ delay: morphing ? 0 : 0.6, duration: morphing ? 0.25 : 0.6 }}>
            {APP_NAME.toLowerCase()}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
