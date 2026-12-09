# Security

- **Secrets:** the Gemini key is read only on the server (`GEMINI_API_KEY`). It is never bundled into client code or committed. Use `.env.local` locally and environment variables on Cloud Run / Vercel.
- **Input validation:** every request is parsed with Zod (enums, numeric ranges, date/time formats, string length caps; `<` and `>` stripped). Bodies over 8 KB are rejected.
- **Abuse protection:** per-IP rate limit of 6 plans per minute; identical requests are served from a short-lived cache.
- **LLM safety:** user notes are fenced as data in prompts; model output is re-validated against schemas; budget and schedule correctness is enforced by deterministic code.
- **HTTP hardening:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, strict referrer and permissions policies, `X-Powered-By` removed.
- **Firestore:** plans are write-once and readable only by their random id; listing, updates and deletes are denied (`firestore.rules`).

Report a vulnerability by opening a private security advisory on this repository.
