import { describe, expect, it } from "vitest";
import { buildUpiLink, isValidVpa, splitAmount } from "@/lib/upi";

describe("cost split", () => {
  it("rounds each share up so the total is covered", () => {
    expect(splitAmount(15000, 4)).toBe(3750);
    expect(splitAmount(10000, 3)).toBe(3334);
    expect(splitAmount(10000, 0)).toBe(0);
    expect(splitAmount(-5, 2)).toBe(0);
  });
  it("validates UPI IDs", () => {
    expect(isValidVpa("ashwin@okaxis")).toBe(true);
    expect(isValidVpa("a.b-c_9@ybl")).toBe(true);
    expect(isValidVpa("no-at-sign")).toBe(false);
    expect(isValidVpa("x@1bank")).toBe(false);
    expect(isValidVpa("<script>@ybl")).toBe(false);
  });
  it("builds an encoded upi:// link", () => {
    const link = buildUpiLink({ vpa: "ashwin@okaxis", payee: "Ashwin P", amount: 3750, note: "Riya's 21st & cake" });
    expect(link.startsWith("upi://pay?")).toBe(true);
    const params = new URLSearchParams(link.split("?")[1]);
    expect(params.get("pa")).toBe("ashwin@okaxis");
    expect(params.get("am")).toBe("3750.00");
    expect(params.get("cu")).toBe("INR");
    expect(params.get("tn")).toBe("Riya's 21st & cake");
  });
  it("refuses invalid input", () => {
    expect(() => buildUpiLink({ vpa: "bad", payee: "", amount: 10, note: "" })).toThrow();
    expect(() => buildUpiLink({ vpa: "a@ybl", payee: "", amount: 0, note: "" })).toThrow();
  });
});
