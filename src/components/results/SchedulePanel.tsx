"use client";
import { motion, useReducedMotion } from "motion/react";
import type { Plan } from "@/lib/types";
import { BUDGET_COLORS } from "../BudgetPanel";

/** The run-of-show as a vertical timeline. */
export function SchedulePanel({ schedule }: { schedule: Plan["schedule"] }) {
  const reduce = useReducedMotion();
  return (
    <ol className="timeline">
      {schedule.map((slot, i) => (
        <motion.li
          key={`${slot.start}-${slot.title}`}
          className="slot"
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: reduce ? 0 : i * 0.05 }}
        >
          <div className="slot-time">
            {slot.start}–{slot.end}
          </div>
          <div className="slot-body" style={{ borderLeftColor: BUDGET_COLORS[i % BUDGET_COLORS.length] }}>
            <div className="slot-title">{slot.title}</div>
            <div className="slot-meta">
              Owner: {slot.owner}
              {slot.notes ? ` · ${slot.notes}` : ""}
            </div>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
