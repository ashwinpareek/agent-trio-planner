/**
 * Occasio mark: a lime planner page with binder rings. Three days are marked by the
 * agents (violet circle = Mastermind, amber square = Workhorse, red triangle = Devil's
 * Advocate), one day is checked, and a clock badge stands for the schedule.
 */
export const APP_NAME = "Occasio";

export const CAL = { x: 6, y: 10, w: 52, h: 46, header: 12 };
export const GRID = { cols: 4, rows: 3, x: 10, y: 26, cell: 8, gap: 2.6 };
/** The checked day: the intro zooms into this cell. */
export const CHECK_CELL = { col: 1, row: 1 };
export const CLOCK = { cx: 50, cy: 50, r: 11 };

export const cellPos = (col: number, row: number) => ({
  x: GRID.x + col * (GRID.cell + GRID.gap),
  y: GRID.y + row * (GRID.cell + GRID.gap),
});

export const AGENT_CELLS: Array<{ col: number; row: number; color: string; shape: "circle" | "square" | "triangle" }> =
  [
    { col: 0, row: 0, color: "#9b8cff", shape: "circle" },
    { col: 2, row: 0, color: "#ffbe55", shape: "square" },
    { col: 3, row: 1, color: "#ff6b6b", shape: "triangle" },
  ];

export function CellMark({ col, row, color, shape }: (typeof AGENT_CELLS)[number]) {
  const { x, y } = cellPos(col, row);
  const c = GRID.cell / 2;
  if (shape === "circle") return <circle cx={x + c} cy={y + c} r="2.6" fill={color} />;
  if (shape === "square")
    return <rect x={x + c - 2.4} y={y + c - 2.4} width="4.8" height="4.8" rx="0.8" fill={color} />;
  return <path d={`M${x + c} ${y + c - 2.8} L${x + c + 3} ${y + c + 2.4} H${x + c - 3} Z`} fill={color} />;
}

export function checkPath(): string {
  const { x, y } = cellPos(CHECK_CELL.col, CHECK_CELL.row);
  return `M${x + 1.8} ${y + 4.3} L${x + 3.5} ${y + 6.1} L${x + 6.4} ${y + 2.3}`;
}

export function Clock({ handAngle = 0 }: { handAngle?: number }) {
  const { cx, cy, r } = CLOCK;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 2} fill="#0a0f0d" />
      <circle cx={cx} cy={cy} r={r} fill="#c6f36b" />
      <circle cx={cx} cy={cy} r={r - 2.2} fill="#0a0f0d" />
      <g style={{ transform: `rotate(${handAngle}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
        <line x1={cx} y1={cy} x2={cx} y2={cy - 5.5} stroke="#c6f36b" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <line x1={cx} y1={cy} x2={cx + 4} y2={cy + 2.4} stroke="#ff6b6b" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="1.1" fill="#c6f36b" />
    </g>
  );
}

/** Rounded page path: top corners for the header, bottom corners for the body. */
function roundedRect(x: number, y: number, w: number, h: number, top: number, bottom: number): string {
  return `M${x + top} ${y} H${x + w - top} Q${x + w} ${y} ${x + w} ${y + top} V${y + h - bottom} Q${x + w} ${y + h} ${x + w - bottom} ${y + h} H${x + bottom} Q${x} ${y + h} ${x} ${y + h - bottom} V${y + top} Q${x} ${y} ${x + top} ${y} Z`;
}

export function CalendarBody({ rings = true }: { rings?: boolean }) {
  const { x, y, w, h, header } = CAL;
  return (
    <>
      <path d={roundedRect(x, y, w, h, 7, 7)} fill="#c6f36b" />
      <path d={roundedRect(x, y + header, w, h - header, 0, 7)} fill="#a9d65a" />
      {rings &&
        [20, 44].map((rx) => (
          <rect
            key={rx}
            x={rx - 2}
            y={y - 5}
            width="4"
            height="10"
            rx="2"
            fill="#eef3ee"
            stroke="#0a0f0d"
            strokeWidth="1.2"
          />
        ))}
    </>
  );
}

export function Cells() {
  const cells = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const { x, y } = cellPos(col, row);
      const checked = col === CHECK_CELL.col && row === CHECK_CELL.row;
      cells.push(
        <rect
          key={`${col}-${row}`}
          x={x}
          y={y}
          width={GRID.cell}
          height={GRID.cell}
          rx="1.8"
          fill={checked ? "#0a0f0d" : "#e6f8c4"}
        />,
      );
    }
  }
  return <>{cells}</>;
}

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <CalendarBody />
      <Cells />
      {AGENT_CELLS.map((c) => (
        <CellMark key={c.color} {...c} />
      ))}
      <path
        d={checkPath()}
        fill="none"
        stroke="#c6f36b"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Clock handAngle={0} />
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
