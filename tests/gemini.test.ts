import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const generateContent = vi.fn();
vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(function () {
    return { models: { generateContent } };
  }),
}));

const { createGeminiClient } = await import("@/lib/agents/gemini");
const { createGeminiAgents } = await import("@/lib/agents/agents");
const { goodPlan, input, TODAY } = await import("./fixtures");

const schema = z.object({ ok: z.boolean() });

describe("Gemini client", () => {
  beforeEach(() => generateContent.mockReset());

  it("requests JSON output with a schema and parses the reply", async () => {
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    const client = createGeminiClient("test-key", "gemini-test");
    await expect(client.generate({ system: "s", prompt: "p", schema })).resolves.toEqual({ ok: true });
    const call = generateContent.mock.calls[0]![0];
    expect(call.model).toBe("gemini-test");
    expect(call.config.responseMimeType).toBe("application/json");
    expect(call.config.responseJsonSchema).toBeTruthy();
    expect(call.config.systemInstruction).toBe("s");
  });

  it("retries once on invalid output", async () => {
    generateContent.mockResolvedValueOnce({ text: '{"ok":"nope"}' }).mockResolvedValueOnce({ text: '{"ok":false}' });
    const client = createGeminiClient("k");
    await expect(client.generate({ system: "s", prompt: "p", schema })).resolves.toEqual({ ok: false });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("throws after two failures", async () => {
    generateContent.mockResolvedValue({ text: "Sorry, I cannot help with that." });
    let message = "";
    try {
      await createGeminiClient("k").generate({ system: "s", prompt: "p", schema });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/no JSON/);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("wires the three agents to the right schemas", async () => {
    const client = createGeminiClient("k");
    const agents = createGeminiAgents(client, TODAY);
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(goodPlan) });
    await expect(agents.workhorse(input, { summary: "", assumptions: [], steps: [] })).resolves.toEqual(goodPlan);
    generateContent.mockResolvedValueOnce({
      text: JSON.stringify({ issues: [{ code: "NO_FIRST_AID", severity: "warning", area: "general", message: "m", fix: "f" }] }),
    });
    const issues = await agents.devilReview(input, goodPlan, []);
    expect(issues[0]!.source).toBe("ai");
  });
});
