/**
 * Builds an iCalendar (.ics) file from a plan: every schedule slot becomes an event
 * on the event day and every checklist task an all-day reminder on its due date.
 * Imports into Google Calendar, Apple Calendar and Outlook.
 */
import type { TrioResult } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** Escapes text per RFC 5545 (backslash, comma, semicolon, newline). */
export function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/[,;]/g, (m) => `\\${m}`)
    .replace(/\r?\n/g, "\\n");
}

/** "2026-12-30" minus n days -> "20261220". */
export function shiftDate(iso: string, minusDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) - minusDays));
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

export function planToIcs(result: TrioResult, stamp: Date = new Date()): string {
  const { plan, input } = result;
  const day = input.date.replace(/-/g, "");
  const dtstamp = `${stamp.getUTCFullYear()}${pad(stamp.getUTCMonth() + 1)}${pad(stamp.getUTCDate())}T000000Z`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Agent Trio//Event Planner//EN", "CALSCALE:GREGORIAN"];

  plan.schedule.forEach((s, i) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:trio-slot-${i}-${day}@agent-trio`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${day}T${s.start.replace(":", "")}00`,
      `DTEND:${day}T${s.end.replace(":", "")}00`,
      `SUMMARY:${escapeIcs(`${plan.title}: ${s.title}`)}`,
      `DESCRIPTION:${escapeIcs(`Owner: ${s.owner}${s.notes ? `. ${s.notes}` : ""}`)}`,
      "END:VEVENT",
    );
  });

  plan.checklist.forEach((c, i) => {
    const due = shiftDate(input.date, c.daysBefore);
    lines.push(
      "BEGIN:VEVENT",
      `UID:trio-task-${i}-${day}@agent-trio`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${due}`,
      `SUMMARY:${escapeIcs(`[${c.priority.toUpperCase()}] ${c.task}`)}`,
      `DESCRIPTION:${escapeIcs(`Owner: ${c.owner}. Due ${c.daysBefore} day(s) before ${plan.title}.`)}`,
      "END:VEVENT",
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
