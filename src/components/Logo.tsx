"use client";
/**
 * Tikdi mark: a lime event ticket with three punched holes, one per agent:
 * circle = Mastermind, square = Workhorse, triangle = Devil's Advocate.
 */
export const TICKET_PATH =
  "M8 14 Q8 8 14 8 H50 Q56 8 56 14 V24 Q50 24 50 32 Q50 40 56 40 V50 Q56 56 50 56 H14 Q8 56 8 50 V40 Q14 40 14 32 Q14 24 8 24 Z";

export function LogoMark({ size = 30, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title} className="logo-mark">
      <path d={TICKET_PATH} fill="#c6f36b" />
      <circle cx="24" cy="24" r="5" fill="#9b8cff" />
      <rect x="35" y="19" width="10" height="10" rx="1.8" fill="#ffbe55" />
      <path d="M32 34 L38 45 H26 Z" fill="#ff6b6b" />
    </svg>
  );
}

export const APP_NAME = "Tikdi";

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word">{APP_NAME}</span>
    </span>
  );
}
