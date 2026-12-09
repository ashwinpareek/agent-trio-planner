"use client";
/**
 * React hook that calls /api/plan and turns the NDJSON stream into UI state.
 */
import { useCallback, useRef, useState } from "react";
import { createNdjsonParser } from "./stream";
import type { AgentId, Breakdown, EventInputRaw, ReviewRound, TrioEvent, TrioResult } from "./types";

export type AgentState = { state: "idle" | "thinking" | "done"; message: string };

export interface FeedEntry {
  id: number;
  agent: AgentId;
  message: string;
}

export interface TrioState {
  running: boolean;
  agents: Record<AgentId, AgentState>;
  feed: FeedEntry[];
  breakdown: Breakdown | null;
  rounds: ReviewRound[];
  result: TrioResult | null;
  error: string | null;
  fieldErrors: Record<string, string>;
}

const idleAgents = (): TrioState["agents"] => ({
  mastermind: { state: "idle", message: "Waiting for your event" },
  workhorse: { state: "idle", message: "Waiting for steps" },
  devil: { state: "idle", message: "Waiting for a draft" },
});

const initial = (): TrioState => ({
  running: false,
  agents: idleAgents(),
  feed: [],
  breakdown: null,
  rounds: [],
  result: null,
  error: null,
  fieldErrors: {},
});

export function reduceEvent(state: TrioState, event: TrioEvent, id: number): TrioState {
  switch (event.type) {
    case "status":
      return {
        ...state,
        agents: { ...state.agents, [event.agent]: { state: event.state, message: event.message } },
        feed: [...state.feed, { id, agent: event.agent, message: event.message }],
      };
    case "log":
      return { ...state, feed: [...state.feed, { id, agent: event.agent, message: event.message }] };
    case "breakdown":
      return { ...state, breakdown: event.breakdown };
    case "review":
      return { ...state, rounds: [...state.rounds, event.round] };
    case "result":
      return { ...state, result: event.result, breakdown: event.result.breakdown, rounds: event.result.rounds };
    case "error":
      return { ...state, error: event.message };
    default:
      return state;
  }
}

export function useTrio() {
  const [state, setState] = useState<TrioState>(initial);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (input: EventInputRaw) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ ...initial(), running: true });

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          details?: Array<{ field: string; message: string }>;
        };
        const fieldErrors = Object.fromEntries((data.details ?? []).map((d) => [d.field, d.message]));
        setState((s) => ({ ...s, running: false, error: data.error ?? "Request failed", fieldErrors }));
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      const parse = createNdjsonParser();
      let counter = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const events = parse(decoder.decode(value, { stream: true }));
        if (events.length) {
          setState((s) => events.reduce((acc, ev) => reduceEvent(acc, ev, ++counter), s));
        }
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setState((s) => ({ ...s, error: "Network error. Check your connection and try again." }));
      }
    } finally {
      setState((s) => ({ ...s, running: false }));
    }
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState(initial());
  }, []);

  return { state, run, reset };
}
