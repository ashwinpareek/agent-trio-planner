"use client";
import { useMemo, useState } from "react";
import type { EventInput, TrioResult } from "@/lib/types";
import { verify, type Check } from "@/lib/verify";

const SCENARIOS: Array<{ id: string; label: string; apply: (i: EventInput) => EventInput }> = [
  { id: "cut", label: "Budget −20%", apply: (i) => ({ ...i, budget: Math.round(i.budget * 0.8) }) },
  { id: "surge", label: "Guests +25%", apply: (i) => ({ ...i, guests: Math.ceil(i.guests * 1.25) }) },
  { id: "short", label: "Event 1 h shorter", apply: (i) => ({ ...i, endTime: shiftTime(i.endTime, -60) }) },
];

function shiftTime(t: string, minutes: number): string {
  const [h, m] = t.split(":").map(Number);
  const total = Math.max(0, (h ?? 0) * 60 + (m ?? 0) + minutes);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className="verify-list">
      {checks.map((c) => (
        <li key={c.label} className={`verify-item verify-${c.status}`}>
          <span className="verify-badge">{c.status === "pass" ? "PASS" : c.status === "warn" ? "WARN" : "FAIL"}</span>
          <span className="verify-label">{c.label}</span>
          <span className="verify-detail">{c.detail}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Verification report computed from the final plan (never hard-coded), plus a
 * stress test that re-runs the same checks under a changed scenario.
 */
export function Verification({ result }: { result: TrioResult }) {
  const [scenario, setScenario] = useState<string | null>(null);
  const checks = useMemo(() => verify(result.input, result), [result]);
  const active = SCENARIOS.find((s) => s.id === scenario);
  const stressed = useMemo(() => (active ? verify(active.apply(result.input), result) : null), [active, result]);
  const passed = checks.filter((c) => c.status === "pass").length;

  return (
    <section className="verify" aria-labelledby="verify-title">
      <div className="verify-head">
        <h3 id="verify-title">
          Verification report{" "}
          <span className="notice">
            · {passed}/{checks.length} checks passed
          </span>
        </h3>
        <div className="chips" role="group" aria-label="Stress test the plan">
          <span className="mono">Stress test</span>
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="chip"
              aria-pressed={scenario === s.id}
              onClick={() => setScenario(scenario === s.id ? null : s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <CheckList checks={checks} />
      {active && stressed && (
        <div className="stress" aria-live="polite">
          <p className="mono">If {active.label.toLowerCase()} — same plan, re-checked</p>
          <CheckList checks={stressed.filter((c) => c.status !== "pass")} />
          {stressed.every((c) => c.status === "pass") && <p className="whatif-ok">✓ The plan still holds.</p>}
        </div>
      )}
    </section>
  );
}
