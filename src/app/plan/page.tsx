"use client";
import { useEffect } from "react";
import { PlannerForm } from "@/components/PlannerForm";
import { AgentStage } from "@/components/AgentStage";
import { Results } from "@/components/Results";
import { Footer, Header } from "@/components/Shell";
import { useTrio } from "@/lib/useTrio";
import { track } from "@/lib/firebase";

/** The planner: form on the left, the agents and the checked plan on the right. */
export default function PlanPage() {
  const { state, run } = useTrio();

  useEffect(() => {
    if (!state.result) return;
    void track("plan_generated", {
      event_type: state.result.input.eventType,
      rounds: state.result.rounds.length,
      mode: state.result.mode,
    });
    document.getElementById("result-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state.result]);

  return (
    <>
      <Header />
      <main id="main" className="plan-page">
        <div className="container plan-head">
          <h1>Plan your event</h1>
          <p className="lede">Fill in four things, or pick an example. The three agents take it from there.</p>
        </div>
        <div className="container workspace">
          <PlannerForm running={state.running} fieldErrors={state.fieldErrors} onSubmit={run} />
          <div className="right-col">
            <AgentStage agents={state.agents} feed={state.feed} rounds={state.rounds} />
            {state.error && (
              <div className="alert" role="alert">
                {state.error}
              </div>
            )}
            {state.result && <Results result={state.result} />}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
