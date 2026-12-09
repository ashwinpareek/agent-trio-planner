import type { AgentId } from "@/lib/types";
import { AGENT_META } from "./agentMeta";

/** Circle = Mastermind, square = Workhorse, triangle = Devil's Advocate. Decorative. */
export function AgentShape({ agent, size = 28, filled = true }: { agent: AgentId; size?: number; filled?: boolean }) {
  const shape = AGENT_META[agent].shape;
  const common = { fill: filled ? "currentColor" : "none", stroke: "currentColor", strokeWidth: 2 };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="agent-shape">
      {shape === "circle" && <circle cx="12" cy="12" r="10" {...common} />}
      {shape === "square" && <rect x="3" y="3" width="18" height="18" rx="2" {...common} />}
      {shape === "triangle" && <path d="M12 2 L22.5 21 H1.5 Z" {...common} />}
    </svg>
  );
}
