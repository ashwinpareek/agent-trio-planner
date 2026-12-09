// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlannerForm } from "@/components/PlannerForm";
import { AgentStage } from "@/components/AgentStage";
import { Results, planToText } from "@/components/Results";
import { reduceEvent, type TrioState } from "@/lib/useTrio";
import type { TrioResult } from "@/lib/types";
import { goodPlan, input } from "./fixtures";

const result: TrioResult = {
  input,
  breakdown: {
    summary: "s",
    assumptions: ["Venue booked"],
    steps: [{ id: "S1", title: "Draft schedule", deliverable: "schedule", assignee: "workhorse", instructions: "" }],
  },
  plan: goodPlan,
  rounds: [
    {
      round: 1,
      approved: false,
      issues: [
        {
          code: "BUDGET_OVER",
          severity: "blocker",
          area: "budget",
          message: "Over by ₹500",
          fix: "Trim decor",
          source: "rule",
        },
      ],
      aiReviewed: true,
      changes: ["Budget: Decor ₹5,000 → ₹4,500"],
    },
    { round: 2, approved: true, issues: [], aiReviewed: true, changes: [] },
  ],
  remaining: [],
  mode: "gemini",
  durationMs: 1200,
};

describe("PlannerForm", () => {
  it("labels every input and submits the values", async () => {
    const onSubmit = vi.fn();
    render(<PlannerForm running={false} fieldErrors={{}} onSubmit={onSubmit} />);
    for (const label of ["Event type", "Date", "Guests", "Budget (₹)", "Starts", "Ends"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole("button", { name: /birthday/i }));
    await userEvent.click(screen.getByRole("button", { name: /plan it/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ eventType: "Birthday party", guests: 30 }));
  });

  it("shows field errors accessibly and disables while running", () => {
    render(<PlannerForm running fieldErrors={{ budget: "Too low" }} onSubmit={() => {}} />);
    const budget = screen.getByLabelText("Budget (₹)");
    expect(budget).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Too low");
    expect(screen.getByRole("button", { name: /planning/i })).toBeDisabled();
  });
});

describe("AgentStage", () => {
  it("shows all three agents and announces the feed politely", () => {
    render(
      <AgentStage
        agents={{
          mastermind: { state: "done", message: "Assigned 3 steps" },
          workhorse: { state: "thinking", message: "Drafting" },
          devil: { state: "idle", message: "Waiting" },
        }}
        feed={[{ id: 1, agent: "devil", message: "Found a clash" }]}
      />,
    );
    expect(screen.getByText("Mastermind")).toBeInTheDocument();
    expect(screen.getAllByText("Devil's Advocate").length).toBeGreaterThan(0);
    expect(screen.getByText("Found a clash").closest("ol")).toHaveAttribute("aria-live", "polite");
  });
});

describe("Results", () => {
  it("renders the schedule and switches tabs with the keyboard", async () => {
    render(<Results result={result} />);
    expect(screen.getByText("Registration")).toBeVisible();
    const scheduleTab = screen.getByRole("tab", { name: "Schedule" });
    scheduleTab.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Budget" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Contingency")).toBeVisible();
  });

  it("shows the review trail with the rejected round and the fix", async () => {
    render(<Results result={result} />);
    await userEvent.click(screen.getByRole("tab", { name: "Review trail" }));
    expect(screen.getByText("SENT BACK")).toBeInTheDocument();
    expect(screen.getByText("APPROVED")).toBeInTheDocument();
    expect(screen.getByText("Fix: Trim decor")).toBeInTheDocument();
    expect(screen.getByText("Budget: Decor ₹5,000 → ₹4,500")).toBeInTheDocument();
  });

  it("lets the user tick off checklist items", async () => {
    render(<Results result={result} />);
    await userEvent.click(screen.getByRole("tab", { name: "Checklist" }));
    const box = screen.getByRole("checkbox", { name: /book venue/i });
    await userEvent.click(box);
    expect(box).toBeChecked();
    expect(screen.getByText("1 of 2 done")).toBeInTheDocument();
  });

  it("exports the plan as plain text", () => {
    const text = planToText(result);
    expect(text).toContain("SCHEDULE");
    expect(text).toContain("Total:");
    expect(text).toContain("[ ] Book venue");
  });
});

describe("reduceEvent", () => {
  const empty: TrioState = {
    running: true,
    agents: {
      mastermind: { state: "idle", message: "" },
      workhorse: { state: "idle", message: "" },
      devil: { state: "idle", message: "" },
    },
    feed: [],
    breakdown: null,
    rounds: [],
    result: null,
    error: null,
    fieldErrors: {},
  };

  it("updates agent status and the feed", () => {
    const next = reduceEvent(empty, { type: "status", agent: "workhorse", state: "thinking", message: "Drafting" }, 1);
    expect(next.agents.workhorse).toEqual({ state: "thinking", message: "Drafting" });
    expect(next.feed).toHaveLength(1);
  });

  it("stores reviews, results and errors", () => {
    let s = reduceEvent(empty, { type: "review", round: result.rounds[0]! }, 1);
    expect(s.rounds).toHaveLength(1);
    s = reduceEvent(s, { type: "result", result }, 2);
    expect(s.result).toBe(result);
    expect(s.rounds).toHaveLength(2);
    s = reduceEvent(s, { type: "error", message: "boom" }, 3);
    expect(s.error).toBe("boom");
  });
});
