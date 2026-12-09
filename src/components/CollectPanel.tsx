"use client";
import { useEffect, useId, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import type { TrioResult } from "@/lib/types";
import { inr } from "@/lib/format";
import { buildUpiLink, isValidVpa, splitAmount } from "@/lib/upi";
import { firebaseEnabled, savePlan } from "@/lib/firebase";

const QR_OPTIONS = { margin: 1, width: 220, color: { dark: "#0a0f0d", light: "#ffffff" } };

/**
 * Collect: split the budget between co-organisers and show a UPI QR anyone can scan
 * to pay their share, plus a QR that opens the shared plan for volunteers.
 */
export function CollectPanel({ result }: { result: TrioResult }) {
  const id = useId();
  const [people, setPeople] = useState(4);
  const [vpa, setVpa] = useState("");
  const [payee, setPayee] = useState("");
  const [payQr, setPayQr] = useState<string>("");
  const [planQr, setPlanQr] = useState<string>("");
  const [planUrl, setPlanUrl] = useState<string>("");
  const [status, setStatus] = useState("");

  const share = splitAmount(result.input.budget, people);
  const vpaOk = isValidVpa(vpa);

  useEffect(() => {
    if (!vpaOk || share <= 0) return;
    let cancelled = false;
    const link = buildUpiLink({ vpa, payee, amount: share, note: `${result.plan.title} share` });
    QRCode.toDataURL(link, QR_OPTIONS)
      .then((url) => !cancelled && setPayQr(url))
      .catch(() => !cancelled && setPayQr(""));
    return () => {
      cancelled = true;
    };
  }, [vpa, vpaOk, payee, share, result.plan.title]);

  const makePlanQr = async () => {
    setStatus("Saving the plan…");
    try {
      const planId = await savePlan(result);
      const url = `${window.location.origin}/plan/${planId}`;
      setPlanUrl(url);
      setPlanQr(await QRCode.toDataURL(url, QR_OPTIONS));
      setStatus("");
    } catch {
      setStatus("Could not save the plan right now.");
    }
  };

  return (
    <div className="collect">
      <section className="collect-card" aria-labelledby={`${id}-split`}>
        <h3 id={`${id}-split`}>Split the cost · UPI QR</h3>
        <p className="notice">Co-organisers scan the code with any UPI app and pay their share straight to you.</p>
        <div className="row">
          <div className="field">
            <label htmlFor={`${id}-people`}>People sharing</label>
            <input
              id={`${id}-people`}
              type="number"
              min={1}
              max={500}
              value={people}
              onChange={(e) => setPeople(Math.max(1, Math.min(500, Math.round(Number(e.target.value) || 1))))}
            />
          </div>
          <div className="field">
            <label htmlFor={`${id}-payee`}>Your name</label>
            <input
              id={`${id}-payee`}
              value={payee}
              maxLength={40}
              onChange={(e) => setPayee(e.target.value)}
              placeholder="e.g. Ashwin"
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor={`${id}-vpa`}>Your UPI ID</label>
          <input
            id={`${id}-vpa`}
            value={vpa}
            maxLength={100}
            autoComplete="off"
            onChange={(e) => setVpa(e.target.value.trim())}
            placeholder="name@okaxis"
            aria-invalid={vpa.length > 0 && !vpaOk ? true : undefined}
            aria-describedby={`${id}-vpa-hint`}
          />
          <span id={`${id}-vpa-hint`} className="field-hint">
            {vpa && !vpaOk
              ? "That doesn't look like a UPI ID (name@bank)."
              : "Stays in your browser; nothing is stored."}
          </span>
        </div>
        <div className="split-result">
          <span className="mono">Each person pays</span>
          <strong>{inr(share)}</strong>
          <span className="notice">
            {inr(result.input.budget)} ÷ {people}
          </span>
        </div>
        {vpaOk && payQr && (
          <figure className="qr">
            <Image
              src={payQr}
              width={220}
              height={220}
              unoptimized
              alt={`UPI QR code to pay ${inr(share)} to ${vpa}`}
            />
            <figcaption className="notice">Scan with GPay, PhonePe, Paytm or any UPI app</figcaption>
          </figure>
        )}
      </section>

      <section className="collect-card" aria-labelledby={`${id}-planqr`}>
        <h3 id={`${id}-planqr`}>Plan QR for volunteers</h3>
        <p className="notice">Print it at the venue: anyone who scans it sees the schedule, budget and checklist.</p>
        {planQr ? (
          <figure className="qr">
            <Image src={planQr} width={220} height={220} unoptimized alt="QR code that opens this plan" />
            <figcaption className="notice">
              <a href={planUrl}>{planUrl}</a>
            </figcaption>
          </figure>
        ) : firebaseEnabled ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={makePlanQr}>
            Make plan QR
          </button>
        ) : (
          <p className="notice">Sharing is not configured on this deployment.</p>
        )}
        <p className="notice" role="status" aria-live="polite">
          {status}
        </p>
      </section>
    </div>
  );
}
