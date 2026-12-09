// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useTrio } from "@/lib/useTrio";
import { logError } from "@/lib/log";
import type { EventInputRaw } from "@/lib/types";
import { reviewedResult } from "./fixtures";

const raw: EventInputRaw = {
  eventType: "Birthday party",
  date: "2026-12-20",
  budget: 20000,
  guests: 30,
  startTime: "18:00",
  endTime: "22:00",
  notes: "",
};

function ndjson(lines: unknown[]): Response {
  return new Response(lines.map((l) => JSON.stringify(l)).join("\n") + "\n", {
    headers: { "content-type": "application/x-ndjson" },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("useTrio", () => {
  it("streams agent events into state and ends with the result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        ndjson([
          { type: "log", agent: "mastermind", message: "Splitting the job" },
          { type: "result", result: reviewedResult },
        ]),
      ),
    );
    const { result } = renderHook(() => useTrio());
    await act(() => result.current.run(raw));
    await waitFor(() => expect(result.current.state.running).toBe(false));
    expect(result.current.state.result?.plan.title).toBe(reviewedResult.plan.title);
    expect(result.current.state.feed.some((f) => f.message === "Splitting the job")).toBe(true);
  });

  it("maps validation errors from the API onto fields", async () => {
    const body = { error: "Please check the event details.", details: [{ field: "budget", message: "Too low" }] };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 400 })));
    const { result } = renderHook(() => useTrio());
    await act(() => result.current.run(raw));
    expect(result.current.state.error).toBe(body.error);
    expect(result.current.state.fieldErrors).toEqual({ budget: "Too low" });
  });

  it("reports network failures and can be reset", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    const { result } = renderHook(() => useTrio());
    await act(() => result.current.run(raw));
    expect(result.current.state.error).toMatch(/network/i);
    act(() => result.current.reset());
    expect(result.current.state.error).toBeFalsy();
  });
});

describe("logError", () => {
  it("logs a truncated message and never the raw error object", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logError("ctx", new Error("x".repeat(500)));
    logError("ctx", "not an error");
    expect(spy.mock.calls[0]?.[0]).toHaveLength("[occasio] ctx: ".length + 300);
    expect(spy.mock.calls[1]?.[0]).toBe("[occasio] ctx: unknown error");
    spy.mockRestore();
  });
});
