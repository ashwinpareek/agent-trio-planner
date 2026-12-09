// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { Hero } from "@/components/Hero";
import { Story } from "@/components/Story";
import { Footer, Header } from "@/components/Shell";
import { APP_NAME, Logo, LogoMark } from "@/components/Logo";
import { Intro } from "@/components/Intro";
import { CalendarIntro } from "@/components/CalendarIntro";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

async function axeViolations(container: HTMLElement): Promise<string[]> {
  const { violations } = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return violations.map((v) => `${v.id}: ${v.help}`);
}

describe("landing page", () => {
  it("renders the hero with a single h1 and a link to the planner", async () => {
    const { container } = render(<Hero />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelector('a[href="/plan"]')).not.toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("explains the problem and the trio in the story section", async () => {
    const { container } = render(<Story />);
    expect(container.querySelector("#how")).not.toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("header and footer carry the brand and navigation landmarks", async () => {
    const { container } = render(
      <>
        <Header />
        <Footer />
      </>,
    );
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(container.textContent).toContain(APP_NAME);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("logo mark is decorative and the wordmark is readable", () => {
    const { container } = render(
      <>
        <Logo />
        <LogoMark size={40} />
      </>,
    );
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent).toContain(APP_NAME);
  });
});

describe("intro", () => {
  it("is skipped for users who prefer reduced motion", () => {
    const spy = vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    const { container } = render(<Intro />);
    expect(container).toBeEmptyDOMElement();
    expect(document.documentElement).not.toHaveClass("splash-hold");
    spy.mockRestore();
  });

  it("can be skipped with a labelled button", async () => {
    const onDone = vi.fn();
    render(<CalendarIntro onDone={onDone} />);
    await userEvent.click(screen.getByRole("button", { name: /skip/i }));
    expect(onDone).toHaveBeenCalledOnce();
  });
});
