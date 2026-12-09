"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { Results } from "@/components/Results";
import { Footer, Header } from "@/components/Shell";
import { loadPlan } from "@/lib/firebase";
import type { TrioResult } from "@/lib/types";

/** Read-only view of a plan shared through Firestore. */
export default function SharedPlan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [result, setResult] = useState<TrioResult | null>(null);
  const [status, setStatus] = useState<"loading" | "missing" | "ready">("loading");

  useEffect(() => {
    loadPlan(id)
      .then((r) => {
        setResult(r);
        setStatus(r ? "ready" : "missing");
      })
      .catch(() => setStatus("missing"));
  }, [id]);

  return (
    <>
      <Header />
      <main id="main" className="container" style={{ paddingBottom: 40 }}>
        {status === "loading" && <p role="status">Loading shared plan…</p>}
        {status === "missing" && (
          <div className="card">
            <h1 style={{ fontSize: "1.3rem" }}>Plan not found</h1>
            <p className="notice">
              This link may be wrong or expired. <Link href="/">Plan a new event</Link>.
            </p>
          </div>
        )}
        {status === "ready" && result && <Results result={result} shareable={false} />}
      </main>
      <Footer />
    </>
  );
}
