"use client";
import { motion, useReducedMotion } from "motion/react";

/**
 * Trio mark: a lime planner tray holding the three agents
 * (violet circle = Mastermind, amber square = Workhorse, red triangle = Devil's Advocate).
 */
export function LogoMark({ size = 30, animated = false }: { size?: number; animated?: boolean }) {
  const reduce = useReducedMotion();
  const drop = (i: number) =>
    animated && !reduce
      ? { initial: { y: -40, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { delay: 0.15 + i * 0.14, type: "spring" as const, stiffness: 260, damping: 14 } }
      : {};
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <motion.circle cx="18" cy="24" r="9" fill="#9b8cff" {...drop(0)} />
      <motion.rect x="25" y="12" width="15" height="15" rx="2.5" fill="#ffbe55" {...drop(1)} />
      <motion.path d="M48 9 L57 27 H39 Z" fill="#ff6b6b" {...drop(2)} />
      <path d="M6 30 H58 L52 56 Q51.3 59 48 59 H16 Q12.7 59 12 56 Z" fill="#c6f36b" />
      <rect x="22" y="39" width="20" height="6" rx="3" fill="#0a0f0d" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word">trio</span>
    </span>
  );
}
