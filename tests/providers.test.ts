import { describe, expect, it } from "vitest";
import { buildLlm, geminiKeys, geminiModels, parseList } from "@/lib/agents/providers";
import { DEFAULT_MODEL } from "@/lib/agents/gemini";

describe("provider configuration", () => {
  it("parses comma-separated lists, trimming blanks and duplicates", () => {
    expect(parseList(" a, b ,,a ")).toEqual(["a", "b"]);
    expect(parseList(undefined)).toEqual([]);
  });

  it("puts primary keys before backup keys without repeating any", () => {
    expect(geminiKeys({ GEMINI_API_KEY: "k1,k2", GEMINI_API_KEY_BACKUP: "k2, k3" })).toEqual(["k1", "k2", "k3"]);
    expect(geminiKeys({ GEMINI_API_KEY_BACKUP: "only" })).toEqual(["only"]);
  });

  it("falls back to the default model when none is set", () => {
    expect(geminiModels({})).toEqual([DEFAULT_MODEL]);
    expect(geminiModels({ GEMINI_MODEL: "a, b" })).toEqual(["a", "b"]);
  });

  it("returns no client when nothing is configured, and one when a key is set", () => {
    expect(buildLlm({})).toBeNull();
    expect(buildLlm({ GEMINI_API_KEY_BACKUP: "k" })).not.toBeNull();
  });
});
