"use client";
import { useMemo, useState } from "react";
import type { ChecklistItem } from "@/lib/types";
import { leadBucket } from "@/lib/format";

interface Entry {
  item: ChecklistItem;
  index: number;
}

/** Groups tasks into lead-time buckets ("2+ weeks before" … "Event day"), earliest first. */
export function groupByLead(checklist: ChecklistItem[]): Array<[string, Entry[]]> {
  const groups = new Map<string, Entry[]>();
  checklist
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.daysBefore - a.item.daysBefore)
    .forEach((entry) => {
      const key = leadBucket(entry.item.daysBefore);
      groups.set(key, [...(groups.get(key) ?? []), entry]);
    });
  return [...groups.entries()];
}

/** Tick-off checklist grouped by how far ahead each task is due. */
export function ChecklistPanel({ checklist }: { checklist: ChecklistItem[] }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const groups = useMemo(() => groupByLead(checklist), [checklist]);

  const toggle = (index: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  return (
    <>
      <p className="notice" aria-live="polite">
        {done.size} of {checklist.length} done
      </p>
      {groups.map(([bucket, items]) => (
        <div className="check-group" key={bucket}>
          <h3>{bucket}</h3>
          <ul className="check-list">
            {items.map(({ item, index }) => {
              const checked = done.has(index);
              const id = `check-${index}`;
              return (
                <li key={id} className={`check ${checked ? "check-done" : ""}`}>
                  <input id={id} type="checkbox" checked={checked} onChange={() => toggle(index)} />
                  <label htmlFor={id}>
                    {item.task}
                    <div className="notice">
                      {item.owner} · {item.daysBefore === 0 ? "on the day" : `${item.daysBefore} day(s) before`}
                    </div>
                  </label>
                  <span className={`badge badge-${item.priority}`}>{item.priority}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}
