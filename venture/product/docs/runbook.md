# Incident Runbook — ScopeBrim (`venture/product/docs/runbook.md`)

> Written so someone **other than the founder** can follow it calmly during a 2 a.m. incident.
> **Secrets rule:** NEVER paste raw passwords or API keys into this file. Access lives in **Cloudflare Dashboard Secrets**, **Neon Console**, and the founder's password manager vault.

## Emergency Stop Switch (All Incidents)
- **`WorkerCoordinatorDO` Stop Switch:** `WorkerCoordinatorDO.triggerStopSwitch()` is built and tested offline (`test/handoff.test.ts`) to pause new Workflow starts immediately while preserving active durable checkpoints; live Durable Object / Workflow bindings and protected admin trigger route remain **`[PENDING]`**.

## Top 5 Likely Incidents

### 1. Proposal Workflows Stuck / Finishing Late (`SLO-1`)
- **Find:** Filter OTel traces by `component=workflow` and `status!=OK`, trace one `correlationId` end to end.
- **Stop:** Flip `WorkerCoordinatorDO` stop switch if retry storm is growing.
- **Fix:** Check `ai_gateway` latency/429s; resume once upstream recovers (`ProposalLifecycle` retries safely with stable ID).
- **Communicate:** Update `venture/docs/security/status-page.md` if delayed >15 min.

### 2. Database Connection Exhaustion (Burst Load)
- **Find:** Check Neon dashboard active connections vs. limit and `duration_ms` spike in `usage_events`.
- **Stop:** Cap concurrent starts in `WorkerCoordinatorDO`.
- **Fix:** Confirm `-pooler` / Hyperdrive connection string is active; reduce burst concurrency.
- **Communicate:** Post degraded-performance banner on status page until latency returns under 5 min.

### 3. Suspected Cross-Tenant Leak (Severity 0)
- **Find:** Search `AdminAuditLog` + OTel `company_id` attributes across the affected `correlationId`.
- **Stop:** **Immediately** flip `WorkerCoordinatorDO` stop switch + revoke affected API keys (`public-api.ts`).
- **Fix:** Reproduce in isolated staging branch, add failing regression test, fix RLS/filter, deploy only after CI cross-tenant suite passes.
- **Communicate:** Notify affected company owner directly with exact verified facts (never speculate).

### 4. Model Provider Outage or Cost Spike
- **Find:** Check AI Gateway dashboard + 24h rolling cost/job alert.
- **Stop:** Pause non-urgent background jobs via `WorkerCoordinatorDO`.
- **Fix:** Verify `routeModel()` fails closed (never routes restricted briefs to unpaid fallback tiers!).
- **Communicate:** State clearly on status page that drafts are paused temporarily; existing proposals remain readable.

### 5. Accidental Secret Exposure
- **Find:** Confirm which key/token appeared and in which environment (staging vs. prod).
- **Stop:** Revoke & rotate the key immediately in Cloudflare Secrets / provider console.
- **Fix:** Audit `AdminAuditLog` for unexpected sign-ins/exports; scrub commit history if ever pushed.
- **Communicate:** Disclose promptly if any customer-facing token was affected.
