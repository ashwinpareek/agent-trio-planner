/**
 * Occasio mark: a lime venue (house) whose lit window holds the three agents:
 * violet circle = Mastermind, amber square = Workhorse, red triangle = Devil's Advocate.
 * The intro animation pushes the camera through this window into the app.
 */
export const APP_NAME = "Occasio";

export const HOUSE = {
  roof: "M6 30 L32 7 L58 30 Z",
  body: "M13 28 H51 V56 Q51 58 49 58 H15 Q13 58 13 56 Z",
  window: { x: 21, y: 33, w: 22, h: 18 },
  /** centre of the window, used as the zoom origin */
  focus: { x: 32, y: 42 },
};

/** Three balloons tied to the roof peak, one per agent colour. */
export const BALLOONS = [
  { cx: 20, cy: -10, color: "#9b8cff", tilt: -8 },
  { cx: 32, cy: -17, color: "#ffbe55", tilt: 0 },
  { cx: 44, cy: -10, color: "#ff6b6b", tilt: 8 },
];
export const KNOT = { x: 32, y: 7 };
export const MARK_VIEWBOX = "-4 -27 72 88";

export function Balloon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx="6" ry="7.2" fill={color} />
      <path d={`M${cx - 1.4} ${cy + 7.6} L${cx} ${cy + 6.6} L${cx + 1.4} ${cy + 7.6} Z`} fill={color} />
      <ellipse cx={cx - 2} cy={cy - 2.5} rx="1.4" ry="2.2" fill="#fff" opacity="0.35" />
    </g>
  );
}

export function WindowAgents() {
  return (
    <>
      <circle cx="27" cy="38.5" r="3.2" fill="#9b8cff" />
      <rect x="34" y="35.5" width="6" height="6" rx="1" fill="#ffbe55" />
      <path d="M32 42.5 L36 49 H28 Z" fill="#ff6b6b" />
    </>
  );
}

export function LogoMark({ size = 30 }: { size?: number }) {
  const { window: w } = HOUSE;
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX} aria-hidden="true" className="logo-mark">
      {BALLOONS.map((b) => (
        <path key={b.color} d={`M${b.cx} ${b.cy + 7.6} Q${(b.cx + KNOT.x) / 2} ${KNOT.y - 4} ${KNOT.x} ${KNOT.y}`} stroke="#d5ddd7" strokeWidth="0.9" fill="none" />
      ))}
      {BALLOONS.map((b) => (
        <Balloon key={b.color} {...b} />
      ))}
      <path d={HOUSE.roof} fill="#c6f36b" />
      <path d={HOUSE.body} fill="#c6f36b" />
      <rect x={w.x} y={w.y} width={w.w} height={w.h} rx="2.5" fill="#0a0f0d" />
      <WindowAgents />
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
