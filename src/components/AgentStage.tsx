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

const STATE_LABEL = { idle: "Waiting", thinking: "Working", done: "Done" } as const;

/**
 * Pipeline view: Mastermind → Workhorse → Devil's Advocate, with the "sent back"
 * loop lighting up whenever Devil's Advocate rejects a draft.
 */
export function AgentStage({ agents, feed, rounds = [] }: Props) {
  const reduce = useReducedMotion();
  const sentBack = rounds.filter((r) => !r.approved).length;
  const looping = agents.workhorse.state === "thinking" && sentBack > 0;
  const approved = rounds.at(-1)?.approved ?? false;

  return (
    <section className="card stage" aria-labelledby="stage-title">
      <div className="card-head">
        <h2 id="stage-title">Agents</h2>
        <div className="chips-row" aria-live="polite">
          <span className="kpi-chip">Draft {Math.max(rounds.length, 0) || "–"}</span>
          <span className={`kpi-chip ${sentBack ? "kpi-warn" : ""}`}>{sentBack} sent back</span>
          {approved && <span className="kpi-chip kpi-ok">Approved</span>}
        </div>
      </div>

      <div className="pipeline">
        {AGENTS.map((id, i) => {
          const a = agents[id];
          return (
            <div key={id} className="pipe-cell">
              <motion.article
                className={`agent-card agent-${id}`}
                data-state={a.state}
                animate={{ y: a.state === "thinking" && !reduce ? -4 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                aria-label={`${AGENT_META[id].name}: ${STATE_LABEL[a.state]}. ${a.message}`}
              >
                <div className="agent-top">
                  <span className="agent-icon">
                    <AgentShape agent={id} size={18} />
                  </span>
                  <span className={`state-tag state-${a.state}`}>
                    {a.state === "thinking" && <span className="spinner" aria-hidden="true" />}
                    {STATE_LABEL[a.state]}
                  </span>
                </div>
                <h3>{AGENT_META[id].name}</h3>
                <p className="agent-role">{AGENT_META[id].role}</p>
                <motion.p
                  key={a.message}
                  className="agent-msg"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {a.message}
                </motion.p>
              </motion.article>
              {i < 2 && (
                <span className="pipe-arrow" data-on={agents[AGENTS[i + 1]!].state !== "idle"} aria-hidden="true">
                  →
                </span>
              )}
            </div>
          );
        })}
        <div className="loop" data-on={looping} aria-hidden="true">
          <svg viewBox="0 0 400 34" preserveAspectRatio="none">
            <path d="M370 4 C 370 30, 330 30, 200 30 C 60 30, 30 30, 30 4" />
          </svg>
          <span>{sentBack ? `Sent back ${sentBack}× for fixes` : "Sent back if anything fails"}</span>
        </div>
      </div>

      <div className="chat">
        <h3 className="sub-label">Team chat</h3>
        {feed.length === 0 ? (
          <p className="muted">Pick an example and press Plan. Every hand-off between the agents shows up here.</p>
        ) : (
          <ol className="feed" aria-live="polite" aria-relevant="additions">
            {feed.map((entry) => (
              <motion.li
                key={entry.id}
                className="feed-item"
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <span className={`feed-icon agent-${entry.agent}`}>
                  <AgentShape agent={entry.agent} size={12} />
                </span>
                <span className="feed-agent">{AGENT_META[entry.agent].name}</span>
                <span>{entry.message}</span>
              </motion.li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
