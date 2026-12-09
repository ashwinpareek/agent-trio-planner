/**
 * Occasio mark: an "O" made of three arcs, one per agent
 * (violet Mastermind, amber Workhorse, red Devil's Advocate), closed around a lime check:
 * three agents, one checked plan.
 */
export const APP_NAME = "Occasio";

const R = 22;
const C = 32;
const GAP = 14; // degrees of gap between arcs

function arc(startDeg: number, endDeg: number): string {
  const p = (d: number) => {
    const a = ((d - 90) * Math.PI) / 180;
    return `${(C + R * Math.cos(a)).toFixed(2)} ${(C + R * Math.sin(a)).toFixed(2)}`;
  };
  return `M ${p(startDeg)} A ${R} ${R} 0 0 1 ${p(endDeg)}`;
}

export const ARCS: Array<{ d: string; color: string }> = [
  { d: arc(GAP / 2, 120 - GAP / 2), color: "#9b8cff" },
  { d: arc(120 + GAP / 2, 240 - GAP / 2), color: "#ffbe55" },
  { d: arc(240 + GAP / 2, 360 - GAP / 2), color: "#ff6b6b" },
];
export const CHECK = "M22 33 L29 40 L43 25";

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      {ARCS.map((a) => (
        <path key={a.color} d={a.d} fill="none" stroke={a.color} strokeWidth="8" strokeLinecap="round" />
      ))}
      <path d={CHECK} fill="none" stroke="#c6f36b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word">{APP_NAME}</span>
    </span>
  );
}
