import type { TrioResult } from "@/lib/types";
import { budgetTotal } from "@/lib/validators";
import { inr, percent } from "@/lib/format";

/** Count of blockers raised in rounds that were sent back to Workhorse. */
export const blockersFixed = (rounds: TrioResult["rounds"]): number =>
  rounds.filter((r) => !r.approved).reduce((n, r) => n + r.issues.filter((i) => i.severity === "blocker").length, 0);

/** Four headline numbers: allocated, per guest, review rounds, tasks. */
export function SummaryStats({ result }: { result: TrioResult }) {
  const { plan, input, rounds } = result;
  const total = budgetTotal(plan);
  const stats = [
    { label: "Allocated", value: inr(total), note: `${percent(total, input.budget)}% of ${inr(input.budget)}` },
    { label: "Per guest", value: inr(Math.round(total / input.guests)), note: `${input.guests} guests` },
    { label: "Review rounds", value: String(rounds.length), note: `${blockersFixed(rounds)} blocker(s) fixed` },
    {
      label: "Tasks",
      value: String(plan.checklist.length),
      note: `${plan.checklist.filter((c) => c.priority === "high").length} high priority`,
    },
  ];
  return (
    <div className="summary-grid">
      {stats.map((s) => (
        <div className="stat" key={s.label}>
          <div className="stat-label">{s.label}</div>
          <div className="stat-value">{s.value}</div>
          <div className="notice">{s.note}</div>
        </div>
      ))}
    </div>
  );
}
