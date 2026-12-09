"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AGENTS, type AgentId } from "@/lib/types";
import type { AgentState, FeedEntry } from "@/lib/useTrio";
import { AGENT_META } from "./agentMeta";

interface Props {
  agents: Record<AgentId, AgentState>;
  feed: FeedEntry[];
}

export function AgentStage({ agents, feed }: Props) {
  const reduce = useReducedMotion();
  return (
    <section className="stage" aria-labelledby="stage-title">
      <h2 id="stage-title" className="sr-only">
        Agent activity
      </h2>
      <div className="agents">
        {AGENTS.map((id, index) => {
          const meta = AGENT_META[id];
          const agent = agents[id];
          return (
            <motion.article
              key={id}
              className="agent"
              data-state={agent.state}
              style={{ ["--agent" as string]: meta.color }}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0, scale: agent.state === "thinking" && !reduce ? 1.02 : 1 }}
              transition={{ delay: reduce ? 0 : index * 0.08, type: "spring", stiffness: 260, damping: 22 }}
              aria-label={`${meta.name}: ${agent.message}`}
            >
              <div className="agent-head">
                <div className="avatar" aria-hidden="true">
                  {meta.icon}
                </div>
                <div>
                  <div className="agent-name">{meta.name}</div>
                  <div className="agent-role">{meta.role}</div>
                </div>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={agent.message}
                  className="agent-msg"
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  {agent.message}
                </motion.p>
              </AnimatePresence>
              <div className="agent-state">
                <span className="dot" aria-hidden="true" />
                {agent.state === "thinking" ? "Working" : agent.state === "done" ? "Done" : "Idle"}
              </div>
            </motion.article>
          );
        })}
      </div>

      {feed.length > 0 && (
        <div className="card feed-card">
          <h2>Team chat</h2>
          <ol className="feed" aria-live="polite" aria-relevant="additions" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {feed.map((entry) => (
              <motion.li
                key={entry.id}
                className="feed-item"
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                style={{ ["--agent" as string]: AGENT_META[entry.agent].color }}
              >
                <span className="feed-agent">{AGENT_META[entry.agent].name}</span>
                <span>{entry.message}</span>
              </motion.li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
