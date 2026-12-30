Done when: ScopeBrim runs a 10× pilot-volume load test with zero cross-tenant leaks and zero PII in OpenTelemetry correlation-ID traces, defines customer-symptom SLOs and alerts, documents a Neon PITR restore drill, a 5-incident runbook (with coordinator stop switch), an incident drill worksheet, and a status page linked from `security-page.md` — keeping offline vs. live/Defence 5 status completely honest.

**Defence 5 video link (Milestone 5):** https://youtu.be/zflk8h-iTZA *(`4:53`, public / verified playable without sign-in)*
**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev
**Second-AI independent review:** **COMPLETED (`2026-12-31`, ChatGPT)** — see [second-ai-review.md](../venture/docs/second-ai-review.md) §4 *(live PITR restore drill **PASSED `2026-12-31`** in `restore-drill.md`; flags `28s` p95 & `6-hour` retention as pre-customer upgrade gates)*.

# Step 35 — Production Ready (Milestone 5 — Defence 5)

## What I built

- **`venture/product/src/observability/tracing.ts`** — OpenTelemetry-compatible `CorrelationTracer` linking hops (`worker`, `durable_object`, `workflow`, `mcp_server`, `ai_gateway`) by `correlationId` with strict attribute allowlist stripping raw brief text (`rawBrief` canary test).
- **`venture/product/test/load/load-10x.test.ts` & `docs/load-report.md`** — executable 10× pilot burst (`20` synthetic companies × `10` jobs = **`200` concurrent jobs**) verifying `0` cross-tenant leaks, exact money math, and `0` PII in emitted spans (`$0.00` offline run).
- **`venture/product/docs/service-levels.md`** — 3 customer-facing SLOs (`SLO-1`–`SLO-3`) + symptom-only alerts (suppressing noisy internal/CPU alerts).
- **`venture/product/docs/restore-drill.md`** — exact Neon PITR branch restore procedure & verification SQL (status honestly `[PENDING LIVE NEON PRODUCTION BRANCH]`).
- **`venture/product/docs/runbook.md` & `docs/incident-drill.md`** — 5-incident runbook (incl. `WorkerCoordinatorDO` stop switch, no raw passwords stored) + partner drill worksheet (`[PENDING PARTNER DRILL ON LIVE STAGING]`).
- **`venture/docs/security/status-page.md`** — linked from `security-page.md` (`[PENDING hosted URL]`).
- **`venture/docs/decision-log.md`** — recorded Step 35 decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend):** `npm run typecheck` (`0` errors), `npm test` (**80/80 passed** across **17 test files**, `4.52s`), 10× load test **200 concurrent jobs in `203ms`** (`0` cross-tenant leaks, `0` PII in OTel spans), and `check.py secrets`/`people` (**`0` exceptions** across all 11 files).
- **Pending live/human items:** Live staging 10× burst with Neon `-pooler`/Hyperdrive, Neon PITR restore execution, partner incident drill, hosted status-page URL, independent second-AI review, Defence 5 video.

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| 10× load test & tenant safety | A (offline) | 200 concurrent burst jobs, 0 cross-tenant leaks, Neon pooling flagged as expected live bottleneck |
| OTel correlation tracing & zero-PII logs | A | Allowlist strips `rawBrief` canary; spans linked across hops by `correlationId` |
| Service levels, runbook & status page | A | Symptom-only alerts; 5-incident runbook w/ stop switch & no stored secrets |
| Live drills & Defence 5 video | Incomplete (honest) | Pending live staging Neon branch, partner drill, second-AI review, and video recording |

## What I would do differently

- Provision Neon connection pooling (`-pooler`) / Hyperdrive from day one on staging so the live 10× burst test measures real DB headroom immediately.

## Practice Questions

- Practice: 10/10 (Domain 4, Building Universal AI Applications — 4.14 Production Readiness and Release Gates; Q10 order: 4 load-test 10× → 2 set service levels → 1 alert on symptoms → 3 run incident drill with the runbook)
- Missed: none

## Reflection

- What I learned: Production readiness starts by finding what breaks first at 10× pilot volume, defining customer-facing service levels, and alerting on symptoms customers actually feel (like late jobs) instead of noisy internal logs. Correlation IDs tie traces across Workers, Durable Objects, Workflows, and AI Gateway, while tested restore drills on a database branch, a status page, and a drill-tested runbook referencing where access lives (not storing raw passwords) let someone else run an incident cleanly.
- What was hard, and how I got past it: Separating honest offline readiness from real production proof before live cloud traffic exists—I built `CorrelationTracer` with an allowlist stripping customer text, ran a 200-job synthetic load test (`203ms` in-memory, `0` cross-tenant leaks, flagging Neon `-pooler`/Hyperdrive as the likely first live bottleneck), wrote 3 SLOs, the 5-incident runbook, restore procedure, and status page, and left the live Neon PITR restore, partner incident drill, hosted status URL, Defence 5 video, and second-AI review clearly marked `[PENDING]`.
- What I will learn next on my own: Running the 10× load test against live staging Cloudflare Workers + Neon Postgres (with `-pooler` / Hyperdrive) to find the real first bottleneck, executing a real Neon PITR branch restore drill, and running the incident runbook with a partner so I can fix every missing step before re-drilling.
