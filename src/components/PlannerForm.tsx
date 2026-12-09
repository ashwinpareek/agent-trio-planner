"use client";
import { useId, useState, type FormEvent } from "react";
import { EVENT_TYPES, type EventInputRaw } from "@/lib/types";

interface Props {
  running: boolean;
  fieldErrors: Record<string, string>;
  onSubmit: (input: EventInputRaw) => void;
}

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Quick-start examples so judges can try the app in one click. */
const PRESETS: Array<{ label: string; value: Partial<EventInputRaw> }> = [
  {
    label: "🎓 College fest",
    value: {
      eventType: "College fest",
      eventName: "TechNova 2026",
      budget: 150000,
      guests: 400,
      startTime: "09:00",
      endTime: "20:00",
    },
  },
  {
    label: "🧑‍🏫 Workshop",
    value: {
      eventType: "Workshop",
      eventName: "Intro to GenAI",
      budget: 25000,
      guests: 60,
      startTime: "10:00",
      endTime: "16:00",
    },
  },
  {
    label: "🎂 Birthday",
    value: {
      eventType: "Birthday party",
      eventName: "Riya turns 21",
      budget: 15000,
      guests: 30,
      startTime: "18:00",
      endTime: "22:30",
    },
  },
];

export function PlannerForm({ running, fieldErrors, onSubmit }: Props) {
  const id = useId();
  const [form, setForm] = useState<EventInputRaw>({
    eventType: "College fest",
    eventName: "",
    date: isoInDays(21),
    budget: 50000,
    guests: 100,
    startTime: "10:00",
    endTime: "18:00",
    venue: "",
    notes: "",
  });

  const update = <K extends keyof EventInputRaw>(key: K, value: EventInputRaw[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  const err = (field: string) =>
    fieldErrors[field] ? (
      <span id={`${id}-${field}-err`} className="error-text" role="alert">
        {fieldErrors[field]}
      </span>
    ) : null;
  const a11y = (field: string) => ({
    "aria-invalid": fieldErrors[field] ? (true as const) : undefined,
    "aria-describedby": fieldErrors[field] ? `${id}-${field}-err` : undefined,
  });

  return (
    <form className="card form" onSubmit={handleSubmit} aria-labelledby={`${id}-title`} noValidate>
      <h2 id={`${id}-title`}>Your event</h2>

      <div className="chips" role="group" aria-label="Try an example">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="chip"
            onClick={() => setForm((f) => ({ ...f, ...p.value, date: isoInDays(21) }))}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor={`${id}-type`}>Event type</label>
        <select
          id={`${id}-type`}
          value={form.eventType}
          onChange={(e) => update("eventType", e.target.value as EventInputRaw["eventType"])}
          {...a11y("eventType")}
        >
          {EVENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {err("eventType")}
      </div>

      <div className="field">
        <label htmlFor={`${id}-name`}>
          Event name <span className="hint">(optional)</span>
        </label>
        <input
          id={`${id}-name`}
          value={form.eventName}
          maxLength={80}
          onChange={(e) => update("eventName", e.target.value)}
          placeholder="e.g. TechNova 2026"
        />
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor={`${id}-date`}>Date</label>
          <input
            id={`${id}-date`}
            type="date"
            required
            min={isoInDays(0)}
            value={form.date}
            onChange={(e) => update("date", e.target.value)}
            {...a11y("date")}
          />
          {err("date")}
        </div>
        <div className="field">
          <label htmlFor={`${id}-guests`}>Guests</label>
          <input
            id={`${id}-guests`}
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={100000}
            value={form.guests}
            onChange={(e) => update("guests", Number(e.target.value))}
            {...a11y("guests")}
          />
          {err("guests")}
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${id}-budget`}>Budget (₹)</label>
        <input
          id={`${id}-budget`}
          type="number"
          inputMode="numeric"
          required
          min={1000}
          step={500}
          value={form.budget}
          onChange={(e) => update("budget", Number(e.target.value))}
          {...a11y("budget")}
        />
        {err("budget")}
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor={`${id}-start`}>Starts</label>
          <input
            id={`${id}-start`}
            type="time"
            value={form.startTime}
            onChange={(e) => update("startTime", e.target.value)}
            {...a11y("startTime")}
          />
          {err("startTime")}
        </div>
        <div className="field">
          <label htmlFor={`${id}-end`}>Ends</label>
          <input
            id={`${id}-end`}
            type="time"
            value={form.endTime}
            onChange={(e) => update("endTime", e.target.value)}
            {...a11y("endTime")}
          />
          {err("endTime")}
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${id}-venue`}>
          Venue <span className="hint">(optional)</span>
        </label>
        <input
          id={`${id}-venue`}
          value={form.venue}
          maxLength={120}
          onChange={(e) => update("venue", e.target.value)}
          placeholder="e.g. College auditorium, Warangal"
        />
      </div>

      <div className="field">
        <label htmlFor={`${id}-notes`}>
          Anything else? <span className="hint">(optional)</span>
        </label>
        <textarea
          id={`${id}-notes`}
          value={form.notes}
          maxLength={500}
          onChange={(e) => update("notes", e.target.value)}
          placeholder="e.g. outdoor stage, vegetarian food only, chief guest at 5 PM"
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={running} aria-busy={running}>
        {running ? "The trio is planning…" : "Plan it with the trio →"}
      </button>
    </form>
  );
}
