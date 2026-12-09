import type { AgentId } from "@/lib/types";

export const AGENT_META: Record<AgentId, { name: string; role: string; icon: string; color: string }> = {
  mastermind: { name: "Mastermind", role: "Breaks the job into steps and assigns them", icon: "🧠", color: "var(--mastermind)" },
  workhorse: { name: "Workhorse", role: "Completes every step", icon: "🛠️", color: "var(--workhorse)" },
  devil: { name: "Devil's Advocate", role: "Hunts mistakes and sends work back", icon: "😈", color: "var(--devil)" },
};
