// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { PlannerForm } from "@/components/PlannerForm";
import { AgentStage } from "@/components/AgentStage";
import { Results } from "@/components/Results";
import { reviewedResult } from "./fixtures";

/** Runs axe-core (WCAG 2.1 A/AA rules) and returns readable violations. */
async function violations(container: HTMLElement): Promise<string[]> {
  const { violations } = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } }, // jsdom cannot compute layout colours
  });
  return violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}

describe("accessibility (axe-core, WCAG 2.1 AA)", () => {
  it("planner form has no violations, including with field errors", async () => {
    const { container } = render(
      <PlannerForm running={false} fieldErrors={{ budget: "Too low" }} onSubmit={() => {}} />,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("agent stage has no violations", async () => {
    const { container } = render(
      <AgentStage
        agents={{
          mastermind: { state: "done", message: "Assigned 3 steps" },
          workhorse: { state: "thinking", message: "Drafting" },
          devil: { state: "idle", message: "Waiting" },
        }}
        feed={[{ id: 1, agent: "devil", message: "Found a clash" }]}
      />,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("results view has no violations", async () => {
    const { container } = render(<Results result={reviewedResult} />);
    expect(await violations(container)).toEqual([]);
  });
});
