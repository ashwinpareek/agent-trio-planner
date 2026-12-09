import type { AgentId } from "@/lib/types";

/** Each agent has a shape (circle, square, triangle) so it is recognisable without colour. */
export const AGENT_META: Record<
  AgentId,
  { name: string; role: string; detail: string; shape: "circle" | "square" | "triangle" }
> = {
  mastermind: {
    name: "Mastermind",
    role: "Breaks the task into steps and assigns them.",
    detail: "Turns your inputs into 3–6 checkable steps and lists its assumptions.",
    shape: "circle",
  },
  workhorse: {
    name: "Workhorse",
    role: "Completes each step.",
    detail: "Writes the schedule, budget split and checklist, then fixes whatever is sent back.",
    shape: "square",
  },
  devil: {
    name: "Devil's Advocate",
    role: "Checks for mistakes and risks, sends work back.",
    detail: "Code checks the maths, clashes and dates; Gemini hunts safety and logistics risks.",
    shape: "triangle",
  },
};
