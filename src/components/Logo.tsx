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
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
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
