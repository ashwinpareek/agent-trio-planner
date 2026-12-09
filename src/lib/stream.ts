/**
 * Incremental NDJSON parser for the /api/plan stream.
 * Feed it chunks; it returns complete events and keeps partial lines buffered.
 */
import type { TrioEvent } from "./types";

export function createNdjsonParser() {
  let buffer = "";
  return (chunk: string): TrioEvent[] => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    const events: TrioEvent[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        events.push(JSON.parse(trimmed) as TrioEvent);
      } catch {
        // Ignore a malformed line rather than breaking the whole stream.
      }
    }
    return events;
  };
}
