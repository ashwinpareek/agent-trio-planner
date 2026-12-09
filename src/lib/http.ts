/**
 * Small, framework-free helpers for validating incoming API requests.
 * Each returns a typed result instead of throwing, so the route reads top to bottom.
 */

export type BodyResult = { ok: true; body: unknown } | { ok: false; status: 400 | 413; message: string };

/**
 * Reads a JSON body with a hard byte limit. The declared Content-Length is checked
 * first (cheap rejection), then the actual size, since the header can be absent or wrong.
 */
export async function readJsonBody(request: Request, maxBytes: number): Promise<BodyResult> {
  const tooLarge = { ok: false, status: 413, message: "Request is too large." } as const;
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return tooLarge;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) return tooLarge;
  try {
    return { ok: true, body: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, status: 400, message: "Request body must be valid JSON." };
  }
}

/**
 * Blocks cross-site POSTs from browsers (CSRF / quota abuse from other sites).
 * Requests without an Origin header (curl, server-to-server, tests) are allowed;
 * browsers always send Origin on cross-origin POSTs.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
