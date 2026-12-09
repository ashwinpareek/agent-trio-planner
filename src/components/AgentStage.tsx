"use client";
import { motion, useReducedMotion } from "motion/react";
import { AGENTS, type AgentId, type ReviewRound } from "@/lib/types";
import type { AgentState, FeedEntry } from "@/lib/useTrio";
import { AGENT_META } from "./agentMeta";
import { AgentShape } from "./AgentShape";

interface Props {
  agents: Record<AgentId, AgentState>;
  feed: FeedEntry[];
  rounds?: ReviewRound[];
}

/** Agent positions on the dial (degrees, 0 = top, clockwise). */
const ANGLE: Record<AgentId, number> = { mastermind: 0, workhorse: 120, devil: 240 };
const R = 38; // % of the disc radius

const pos = (deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { left: `${50 + R * Math.cos(a)}%`, top: `${50 + R * Math.sin(a)}%` };
};

function activeAgent(agents: Record<AgentId, AgentState>): AgentId | null {
  return AGENTS.find((id) => agents[id].state === "thinking") ?? null;
}

/**
 * Orbit dial (after the dial in the motion library's circle-pair card): the three
 * agents sit on a ring, and the red "plan" token travels to whoever is working.
 */
export function AgentStage({ agents, feed, rounds = [] }: Props) {
  const reduce = useReducedMotion();
  const active = activeAgent(agents);
  const lastRound = rounds.at(-1);
  const holder: AgentId = active ?? (lastRound ? "devil" : "mastermind");
  const tokenPos = pos(ANGLE[holder]);
  const sentBack = rounds.filter((r) => !r.approved).length;
  const status = active ? agents[active].message : lastRound?.approved ? "Plan approved" : feed.length ? "Waiting…" : "Ready when you are";

  return (
    <section className="stage card" aria-labelledby="stage-title">
      <div className="stage-head">
        <h2 id="stage-title">The trio at work</h2>
        <span className="t-label" aria-live="polite">
          {rounds.length ? `Draft ${rounds.length} · ${sentBack} sent back` : "No draft yet"}
        </span>
      </div>

      <div className="stage-body">
        <div className="dial" role="img" aria-label={`Agent dial. ${active ? `${AGENT_META[active].name} is working.` : status}`}>
          <svg className="dial-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={R} />
            {Array.from({ length: 36 }, (_, k) => {
              const a = (k / 36) * Math.PI * 2;
              return <line key={k} x1={50 + 45 * Math.cos(a)} y1={50 + 45 * Math.sin(a)} x2={50 + 47 * Math.cos(a)} y2={50 + 47 * Math.sin(a)} />;
            })}
          </svg>

          {AGENTS.map((id) => (
            <div key={id} className="dial-node" data-state={agents[id].state} style={pos(ANGLE[id])}>
              <AgentShape agent={id} size={30} filled={agents[id].state !== "idle"} />
              <span>{AGENT_META[id].name}</span>
            </div>
          ))}

          <motion.span
            className="token"
            aria-hidden="true"
            animate={{ left: tokenPos.left, top: tokenPos.top, scale: active && !reduce ? [1, 1.35, 1] : 1 }}
            transition={{
              left: { type: "spring", stiffness: 90, damping: 16 },
              top: { type: "spring", stiffness: 90, damping: 16 },
              scale: { repeat: active && !reduce ? Infinity : 0, duration: 1.1 },
            }}
          />

          <div className="dial-center">
            <span className="t-label">{active ? "Working" : lastRound?.approved ? "Checked" : "Status"}</span>
            <motion.p key={status} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              {status}
            </motion.p>
          </div>
        </div>

        <div className="chat">
          <h3 className="t-label">Team chat</h3>
          {feed.length === 0 ? (
            <p className="muted">Pick an example or fill the form. Every message between the agents shows up here.</p>
          ) : (
            <ol className="feed" aria-live="polite" aria-relevant="additions">
              {feed.map((entry) => (
                <motion.li key={entry.id} className="feed-item" initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                  <AgentShape agent={entry.agent} size={14} />
                  <span className="feed-agent">{AGENT_META[entry.agent].name}</span>
                  <span>{entry.message}</span>
                </motion.li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
