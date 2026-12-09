# Occasio · AI Event Planner (The Agent Trio)

_Occasio_ is Latin for "occasion": three AI agents plan yours, and one of them checks it.

> **One plans. One builds. One tries to break it.**
> Three cooperating Gemini agents turn an event type, date, budget and guest count into a **schedule, budget split and checklist** that has been checked for mistakes before you see it.

**Live demo:** https://agent-trio-planner-snowy.vercel.app
**Built for:** PromptWars × Syntax Squad (Hack2skill · Google for Developers), 9 December 2026

![Occasio landing page](docs/app.png)

![A birthday plan: the three agents' team chat, then a checked plan with its verification report](docs/plan.png)

---

## Chosen vertical and problem statement

**The Agent Trio (AI Event Planner).** Organising an event (a college fest, workshop or birthday party) means deciding the schedule, splitting a limited budget and tracking many small tasks. Doing it by hand is slow, and overspending, clashing timings or forgotten items show up too late. A single AI drafts quickly but may not catch its own mistakes.

**The challenge:** an AI Event Planner web app where the user enters the **event type, date, budget and number of guests**, and three AI agents work as a team to create a **schedule, budget split and checklist**:

| Agent                   | Required role                                              | How Agent Trio implements it                                                                                                                                                                                                                                                                                                              |
| ----------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🧠 **Mastermind**       | Breaks the task into steps and assigns them                | Gemini call with a structured-output schema that returns 3–8 steps, each tagged with its deliverable (schedule / budget / checklist) and assigned to Workhorse, plus explicit assumptions. `src/lib/agents/agents.ts`                                                                                                                     |
| 🛠️ **Workhorse**        | Completes each step                                        | Completes **each** of Mastermind's steps in its own Gemini call (schedule, budget and checklist run in parallel, each with its own schema), then merges them. When Devil's Advocate sends work back, only the sections with issues are redone, with the numbered issues to fix.                                                           |
| 😈 **Devil's Advocate** | Checks for mistakes and risks, sends work back to be fixed | **Two layers:** (1) deterministic code checks for things an LLM gets wrong (arithmetic, time clashes, dates); (2) a Gemini risk review for what code cannot see (permissions, power backup, first aid, flow). Any **blocker** sends the plan back to Workhorse, up to 3 rounds. `src/lib/validators.ts`, `src/lib/agents/orchestrator.ts` |

**Goal → result:** the user always receives a plan that is **practical** (Indian market context, owners for every slot and task), **checked** (a visible review trail shows what was rejected and how it was fixed) and **ready to use** (tick-off checklist, print/PDF, copy as text, share link).

### Devil's Advocate in action

![Review trail: drafts sent back, fixed, then approved](docs/review-trail.png)

## How it works

```
User input ──► zod validation ──► Mastermind (Gemini) ──► steps + assumptions
                                         │
                                         ▼
                               Workhorse (Gemini) ──► draft plan
                                         │
                     ┌───────────────────▼───────────────────┐
                     │ Devil's Advocate                       │
                     │  1. Code checks: budget ≤ limit,       │
                     │     contingency 5–10%, food per guest, │
                     │     slot clashes, slots inside hours,  │
                     │     task lead time vs days left …      │
                     │  2. Gemini risk review (no repeats)    │
                     └──────────┬───────────────┬────────────┘
                     blockers?  │ yes           │ no
                                ▼               ▼
                 Workhorse fixes (≤3 rounds)   APPROVED ✓ ──► streamed to UI
                 then deterministic repair as a safety net
```

- **Live agent view:** `/api/plan` streams NDJSON events, so the UI shows each agent thinking, the team chat and every review round as it happens.
- **Logical decisions based on user context:** budget splits, essentials and checks change with event type (a fest needs security and sound; a birthday needs decor), guest count (food per head), hours (slots must fit) and days left (tasks that need more lead time than remains are flagged and compressed as URGENT).
- **Verification report + stress test:** every result shows 8 computed checks (budget, clashes, event hours, contingency, food per guest, lead time, AI review ran, open blockers). One click re-checks the same plan if the budget drops 20%, guests rise 25% or the event gets an hour shorter.
- **Visible fixes:** each sent-back round in the Review trail lists exactly what Workhorse changed ("Budget: Decor ₹8,000 → ₹5,000", "Checklist: added first-aid desk"). If a safety or permission blocker is still open after 3 rounds, the plan is marked **Needs attention**, never approved.
- **What-if budget editor:** change any budget line in the result and Devil's Advocate's code checks re-run instantly in the browser (over budget, contingency, food per guest), with no extra AI call.
- **Split the cost with a UPI QR:** enter how many co-organisers share the budget and your UPI ID; Occasio shows each person's share and a scannable `upi://pay` QR for GPay, PhonePe or Paytm. A second QR opens the shared plan for volunteers at the venue.
- **Add to calendar:** one click exports every schedule slot and every checklist deadline as an `.ics` file for Google Calendar, Apple Calendar or Outlook.
- **Never a broken plan:** if Gemini fails or the loop runs out of rounds, a deterministic repair step fixes the budget, clashes and lead times, so totals are guaranteed to be at or under the budget.
- **Offline mode:** without a Gemini key, the same orchestrator runs rule-based agents, so the app (and the tests) always work.

## Google services used

| Service                                                   | Use                                                                                                                                                                                                                           |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Gemini API** (`@google/genai`, `gemini-3.5-flash-lite`) | All three agents, JSON-schema structured output generated from the Zod schemas. Provider failover: direct Gemini API key first, then Gemini 2.5 Flash through Vercel AI Gateway (keyless OIDC auth), then the offline planner |
| **Cloud Firestore**                                       | Saves an approved plan and creates a shareable read-only link (`/plan/[id]`); write-once security rules in `firestore.rules`                                                                                                  |
| **Google Analytics for Firebase**                         | Anonymous events: `plan_generated`, `plan_shared`                                                                                                                                                                             |
| **Google Cloud Run**                                      | Ready-to-deploy container (`Dockerfile`, Next.js standalone output, `/api/health` probe). The live demo runs on Vercel                                                                                                        |

## Evaluation focus areas

| Area                            | What we did                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code quality**                | TypeScript strict mode with `noUncheckedIndexedAccess`; one Zod schema per boundary; agents behind a `TrioAgents` interface (Gemini and offline implementations); small pure modules; ESLint (Next core-web-vitals + TS) clean                                                                                                                                                                                                                                                                                                                       |
| **Security**                    | Gemini keys are server-only (`GEMINI_API_KEY`, `GEMINI_API_KEY_BACKUP`, never sent to the browser); same-origin check on the API (blocks cross-site POSTs); 0 known dependency vulnerabilities (`npm audit`); all input validated with Zod (enums, ranges, regex, length caps, markup stripped); 8 KB body limit; per-IP rate limiting; user notes fenced as _data_ in prompts against prompt injection; model output re-validated with Zod; strict security headers + CSP; write-once Firestore rules; no secrets in the repo (`.env.example` only) |
| **Efficiency**                  | One request streams all progress (no polling); 10-minute LRU cache for identical requests saves Gemini calls; arithmetic done in code, not tokens; Devil's Advocate told what code already found so it doesn't repeat work; loop stops as soon as there are no blockers; Analytics loaded lazily                                                                                                                                                                                                                                                     |
| **Testing**                     | **127 Vitest tests** across 19 suites, ~86% line coverage with CI-enforced floors: rule checks, repairs, orchestrator loop (reject → fix → approve, repair fallback, failing agents), Gemini client and provider failover, API route (stream, cache, validation, rate limit, body limit, cross-site block), streaming hook, components, and automated **axe-core WCAG 2.1 AA** checks on every screen                                                                                                                                                |
| **Accessibility**               | Semantic landmarks and skip link; every input labelled, errors linked with `aria-describedby` + `aria-invalid`; ARIA tabs with arrow-key navigation; live regions for agent progress; visible focus rings; WCAG AA contrast; `prefers-reduced-motion` respected; intro skippable with a button or Escape; axe-core WCAG 2.1 AA tests in CI; print stylesheet                                                                                                                                                                                         |
| **Problem statement alignment** | Inputs are exactly type, date, budget and guests (+ optional hours/venue/notes); exactly three named agents with the specified roles; Devil's Advocate really sends work back (visible in the Review trail); output is schedule + budget split + checklist                                                                                                                                                                                                                                                                                           |

## Assumptions

- Currency is INR and prices follow typical Indian market rates; amounts are whole rupees.
- An event runs on a single day within the given start and end time.
- Dates must exist (2027-02-31 is rejected); slots that do not fit the event hours are shortened proportionally, never dropped.
- At least ₹80 per guest is needed for food to be realistic (configurable in `validators.ts`).
- A 5–10% contingency is mandatory.
- Plans are AI suggestions; vendors and prices must be confirmed by the organiser.

## Run locally

```bash
git clone https://github.com/ashwinpareek/agent-trio-planner.git
cd agent-trio-planner
npm install
cp .env.example .env.local   # add GEMINI_API_KEY (optional: Firebase web config)
npm run dev                  # http://localhost:3000
npm test                     # 127 tests
npm run check               # lint + typecheck + prettier + tests
```

Without `GEMINI_API_KEY` the app runs in offline mode with rule-based agents.

### Deploy to Cloud Run

```bash
gcloud run deploy agent-trio --source . --region asia-south1 --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=YOUR_KEY
```

## Project structure

```
src/
  app/
    page.tsx               UI: form, agent stage, results
    plan/[id]/page.tsx     shared read-only plan (Firestore)
    api/plan/route.ts      validation, rate limit, cache, NDJSON stream
    api/health/route.ts    liveness probe
  lib/
    agents/prompts.ts      the three system prompts (role, context, rules, output)
    agents/agents.ts       Gemini + offline implementations of the trio
    agents/orchestrator.ts the review loop
    agents/gemini.ts       structured-output Gemini client with timeout and retry
    agents/gateway.ts      Gemini via Vercel AI Gateway + provider failover
    validators.ts          Devil's Advocate code checks
    verify.ts              verification report (computed, never hard-coded)
    diff.ts                what Workhorse changed between drafts
    ics.ts / planText.ts   calendar and text exports
    upi.ts                 cost split + UPI payment link
    config.ts              all tunable limits in one place
    log.ts                 server-side error logging (no secrets, truncated)
    repair.ts              deterministic safety-net repairs
    types.ts               Zod schemas for input, plan and issues
  components/              PlannerForm, AgentStage, Results, Verification, BudgetPanel, CollectPanel
  components/results/      SchedulePanel, ChecklistPanel, ReviewTrail, SummaryStats
tests/                     127 Vitest tests
PROMPTS.md                 key prompts used to build the project and the agents
```

## Key prompts

The agent prompts live in [`src/lib/agents/prompts.ts`](src/lib/agents/prompts.ts), and the prompts used to build the project are documented in [`PROMPTS.md`](PROMPTS.md).

## License

MIT © Ashwin Pareek
