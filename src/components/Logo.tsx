/** Trio mark: a rounded tile holding the three agent shapes (circle, square, triangle). */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <circle cx="10" cy="11" r="4" fill="#fff" />
      <rect x="18" y="7" width="8" height="8" rx="1.6" fill="#fff" />
      <path d="M16 18.5 L21 26 H11 Z" fill="#fff" />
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
