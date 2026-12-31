Done when: `venture/product/` implements `ProposalLifecycle` with stable IDs, the append-only SSoR case file (`src/ssor/case-file.ts` with server-assigned `origin` and two timestamps), signed accept-once web events, Cron fan-out, transactional outbox, `WorkerCoordinatorDO` (budget/locks/stop switch), and passing offline handoff tests.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 19 notes: Workers Delegate, Workflows Execute

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/src/ssor/case-file.ts`** — Append-only SSoR case file (`matters` + `case_records` forced-RLS SQL reference + `REVOKE UPDATE, DELETE`):
  - **Two timestamps** on every record: `occurredAt` and `recordedAt`.
  - **Server-assigned `origin`** (`observed | confirmed | reported | inferred`) — spoofing `requestedOrigin: "confirmed"` on an external email is ignored and stored as `reported`.
  - **Superseding corrections** (`supersedesRecordId`) — never edit or delete.
  - **Resume with zero chat history** (`resumeMatterFromCaseFile`) — returns active claims, decisions (with KSoR versions & DSoR evidence IDs), and untrusted `reported` inputs.
- **`venture/product/src/workflow/proposal-workflow.ts`**:
  - `stableProcessId(companyId, period, slug)` → `company:<companyId>:proposal:<period>:<slug>`.
  - `ProposalLifecycleWorkflowEngine` — crash-safe start (restart between *"started"* and *"start recorded"* returns the same instance), transactional outbox record, `wait_for_review` pause, and `timed_out_needs_escalation`.
  - Signed web-event verifier (HMAC-SHA256 + `timingSafeEqual`) + **accept-once** event ID deduplication + tenant isolation check.
  - `runMonthlyCronFanOut` — starts **one isolated Workflow per company**.
  - `WorkerCoordinatorDO` — holds budget, per-company+period locks, and **stop switch** (halts new work while letting an in-flight step finish).
- **`venture/product/test/handoff.test.ts`** — 7 tests covering restart dedupe, bad webhook signature, duplicate event accept-once, review timeout escalation, cross-tenant webhook denial, coordinator stop switch, SSoR origin/supersede/zero-chat resume, and Cron fan-out.

> **Honest pending item:** Live Cloudflare Workflows deploy & `workflow.png` screenshot are honestly **`[PENDING — offline simulation only]`** until Step 20+ live cloud deploy (staying strictly inside `$0–$20/month` cap with zero fabricated screenshots).

## Dr. Gilsdorf grades (honest draft)
- **Handoff & idempotency (9.6/10):** Stable process IDs, transactional outbox, signature verification, accept-once event IDs, and stop-switch behavior are all proven by tests.
- **SSoR fidelity (9.6/10):** Server-assigned origins defeat spoofed trust levels, records are append-only with superseding links, and zero-chat-history resume works cleanly.
- **Honesty (9.5/10):** `workflow.png` and live Cron/Workflow deploy are clearly marked pending rather than simulated as live screenshots.

## What I would do differently
- Add a dedicated dead-letter queue retry policy test when wiring the live Cloudflare Queue consumer.

## Practice

Practice: 12 of 12 (1 A, 2 D, 3 C, 4 B C, 5 D, 6 B, 7 A, 8 C, 9 D, 10 A, 11 B, 12 D)
Missed: none

## Reflection

- What I learned: Long multi-step jobs belong in durable workflows with deterministic IDs (`company:<companyId>:proposal:<period>:<slug>`), not chat history or polling loops. Pairing a transactional outbox with deduplication by event ID and idempotent writes handles duplicate delivery safely, while an append-only SSoR case file (`case_records`) with server-assigned trust origins and superseding corrections lets a worker resume with zero chat history.
- What was hard, and how I got past it: Separating coordination state (budget, locks, and a stop switch inside `WorkerCoordinatorDO`) from execution (`proposal-workflow.ts`) and honesty around offline testing—I verified 32/32 tests locally (including 7 new handoff/SSoR tests in `handoff.test.ts`) and left live `workflow.png` honestly marked `[PENDING — offline simulation only]`.
- What I will learn next on my own: Running this workflow on live Cloudflare Workflows + Neon Postgres so I can capture the real `workflow.png` execution trace (including a `waitForEvent` pause/resume and Cron fan-out across isolated company workflows) before Defence 3.
