"use client";
import { useEffect } from "react";
import { PlannerForm } from "@/components/PlannerForm";
import { AgentStage } from "@/components/AgentStage";
import { Results } from "@/components/Results";
import { Hero } from "@/components/Hero";
import { Story } from "@/components/Story";
import { Footer, Header } from "@/components/Shell";
import { useTrio } from "@/lib/useTrio";
import { track } from "@/lib/firebase";

export default function Home() {
  const { state, run } = useTrio();

  useEffect(() => {
    if (state.result) {
      void track("plan_generated", {
        event_type: state.result.input.eventType,
        rounds: state.result.rounds.length,
        mode: state.result.mode,
      });
      document.getElementById("result-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [state.result]);

  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Story />
        <h2 id="planner-title" className="container section-title planner-title">
          Plan your event
        </h2>
        <div id="planner" className="container workspace" aria-labelledby="planner-title">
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
