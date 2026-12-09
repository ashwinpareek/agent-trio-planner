/**
 * Firebase (Google) integration, client side only:
 * - Firestore: save a checked plan and share it by link
 * - Analytics: anonymous usage events (plan generated, plan shared)
 * All functions are no-ops when Firebase env vars are not configured.
 */
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { addDoc, collection, doc, getDoc, getFirestore, serverTimestamp } from "firebase/firestore";
import { EventInputSchema, PlanSchema, type TrioResult } from "./types";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.projectId && config.appId);

function app(): FirebaseApp | null {
  if (!firebaseEnabled || typeof window === "undefined") return null;
  return getApps().length ? getApp() : initializeApp(config);
}

/** Logs an anonymous Analytics event; silently ignored if unsupported (e.g. blocked by the browser). */
export async function track(event: string, params: Record<string, string | number> = {}): Promise<void> {
  const instance = app();
  if (!instance || !config.measurementId) return;
  try {
    const { getAnalytics, isSupported, logEvent } = await import("firebase/analytics");
    if (await isSupported()) logEvent(getAnalytics(instance), event, params);
  } catch {
    // Analytics must never break the app.
  }
}

/** Saves a plan to Firestore and returns its shareable id. */
export async function savePlan(result: TrioResult): Promise<string> {
  const instance = app();
  if (!instance) throw new Error("Sharing is not configured");
  const ref = await addDoc(collection(getFirestore(instance), "plans"), {
    result: JSON.parse(JSON.stringify(result)) as unknown,
    createdAt: serverTimestamp(),
    v: 1,
  });
  void track("plan_shared", { event_type: result.input.eventType });
  return ref.id;
}

export async function loadPlan(id: string): Promise<TrioResult | null> {
  const instance = app();
  if (!instance || !/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
  const snap = await getDoc(doc(getFirestore(instance), "plans", id));
  if (!snap.exists()) return null;
  return parseSharedResult((snap.data() as { result?: unknown }).result);
}

/** Shared plans come from the database, so they are re-validated before rendering. */
export function parseSharedResult(value: unknown): TrioResult | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<TrioResult>;
  const input = EventInputSchema.safeParse(candidate.input);
  const plan = PlanSchema.safeParse(candidate.plan);
  if (!input.success || !plan.success || !candidate.breakdown || !Array.isArray(candidate.rounds)) return null;
  return { ...(candidate as TrioResult), input: input.data, plan: plan.data };
}
