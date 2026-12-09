/**
 * Cost-split helpers: divide the event budget between co-organisers and build a
 * standard UPI payment link (upi://pay) that any UPI app can scan as a QR code.
 */

/** UPI virtual payment address, e.g. "ashwin@okaxis". */
const VPA_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export const isValidVpa = (vpa: string): boolean => VPA_RE.test(vpa.trim());

/** Equal share per person, rounded up to the nearest rupee so the total is always covered. */
export function splitAmount(total: number, people: number): number {
  if (!Number.isFinite(total) || total <= 0 || !Number.isInteger(people) || people < 1) return 0;
  return Math.ceil(total / people);
}

export interface UpiRequest {
  vpa: string;
  payee: string;
  amount: number;
  note: string;
}

/** Builds a NPCI-format UPI deep link. All values are URL-encoded; note is capped at 50 characters. */
export function buildUpiLink({ vpa, payee, amount, note }: UpiRequest): string {
  if (!isValidVpa(vpa)) throw new Error("Invalid UPI ID");
  if (!(amount > 0)) throw new Error("Amount must be positive");
  const params = new URLSearchParams({
    pa: vpa.trim(),
    pn: payee.trim().slice(0, 40) || "Event organiser",
    am: amount.toFixed(2),
    cu: "INR",
    tn: note.trim().slice(0, 50),
  });
  return `upi://pay?${params.toString()}`;
}
