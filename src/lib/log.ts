/**
 * Server-side error logging. Messages are truncated and never include request
 * bodies or secrets; nothing here is sent to the client.
 */
export function logError(context: string, error: unknown): void {
  const message = error instanceof Error ? error.message.slice(0, 300) : "unknown error";
  console.error(`[occasio] ${context}: ${message}`);
}
