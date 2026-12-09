/** Formatting helpers shared by UI components. */
export const inr = (amount: number): string =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

export const percent = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Groups checklist items into human buckets by lead time. */
export function leadBucket(daysBefore: number): string {
  if (daysBefore >= 14) return "2+ weeks before";
  if (daysBefore >= 7) return "1–2 weeks before";
  if (daysBefore >= 2) return "This week";
  if (daysBefore === 1) return "Day before";
  return "Event day";
}
