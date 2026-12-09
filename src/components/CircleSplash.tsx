"use client";
import { useEffect, useState } from "react";
import { animate, motion, useMotionTemplate, useMotionValue } from "motion/react";
import { LogoMark } from "./Logo";

/**
 * Circle reveal: the logo sits in a ring with a dot orbiting it; then a circle grows
 * from the centre until the page is fully revealed while the logo scales up and fades,
 * and the page blocks fade up one after another.
 */
export function CircleSplash({ onDone }: { onDone: () => void }) {
  const radius = useMotionValue(0);
  const mask = useMotionTemplate`radial-gradient(circle at 50% 50%, transparent ${radius}px, #000 calc(${radius}px + 1px))`;
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const start = setTimeout(() => {
      setOpening(true);
      document.documentElement.classList.add("splash-stagger");
      document.documentElement.classList.remove("splash-hold");
      const max = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 20;
      animate(radius, max, { duration: 1, ease: [0.65, 0, 0.35, 1] }).then(onDone);
    }, 1900);
    return () => clearTimeout(start);
  }, [radius, onDone]);

  return (
    <motion.div className="splash" aria-hidden="true" onClick={onDone} style={{ WebkitMaskImage: mask, maskImage: mask }}>
      <div className="splash-bg" />
      <motion.div className="circle-logo" animate={opening ? { scale: 2.6, opacity: 0 } : { scale: 1, opacity: 1 }} initial={{ scale: 0.6, opacity: 0 }} transition={{ duration: opening ? 0.7 : 0.6 }}>
        <svg viewBox="0 0 120 120" width="180" height="180" className="circle-ring">
          <circle cx="60" cy="60" r="50" fill="none" stroke="#9b8cff" strokeWidth="4" />
        </svg>
        <motion.span className="orbit" animate={{ rotate: 360 }} transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}>
          <i />
        </motion.span>
        <span className="circle-mark">
          <LogoMark size={84} />
        </span>
      </motion.div>
    </motion.div>
  );
}
