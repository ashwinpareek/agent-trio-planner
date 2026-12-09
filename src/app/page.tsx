"use client";
import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { PlannerForm } from "@/components/PlannerForm";
import { AgentStage } from "@/components/AgentStage";
import { Results } from "@/components/Results";
import { Footer, Header } from "@/components/Shell";
import { useTrio } from "@/lib/useTrio";
import { track } from "@/lib/firebase";

export default function Home() {
  const { state, run } = useTrio();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (state.result) {
      void track("plan_generated", {
        event_type: state.result.input.eventType,
        rounds: state.result.rounds.length,
        mode: state.result.mode,
      });
    }
  }, [state.result]);

  const started = state.running || state.feed.length > 0 || state.result || state.error;

  return (
    <>
      <Header />
      <main id="main">
        <section className="container hero" aria-labelledby="hero-title">
          <span className="eyebrow">AI event planner · three agents, one checked plan</span>
          <motion.h1
            id="hero-title"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            One plans. One builds. <span className="grad">One tries to break it.</span>
          </motion.h1>
          <p>
            Enter your event type, date, budget and guests. Mastermind splits the job, Workhorse writes the schedule, budget
            and checklist, and Devil&apos;s Advocate checks the maths, clashes and risks, sending work back until it holds up.
          </p>
        </section>

        <div className="container workspace">
          <PlannerForm running={state.running} fieldErrors={state.fieldErrors} onSubmit={run} />

          <div style={{ display: "grid", gap: 22 }}>
            <AgentStage agents={state.agents} feed={state.feed} />
            {state.error && (
              <div className="alert" role="alert">
                {state.error}
              </div>
            )}
            {state.result ? (
              <Results result={state.result} />
            ) : (
              !started && (
                <div className="card empty">
                  <p style={{ margin: 0 }}>
                    Pick an example on the left or fill in your event, then watch the trio argue their way to a plan.
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
