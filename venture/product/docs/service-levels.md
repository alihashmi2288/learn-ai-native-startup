# Service Levels & Symptom Alerts — ScopeBrim (`venture/product/docs/service-levels.md`)

> Measured from `usage_events` (`venture/product/src/metrics/usage.ts`). Alerts fire **only on symptoms customers feel** — never on noisy internal signals (e.g., "any single error logged" or "CPU > 70%").

## Customer-Facing Service Levels (SLOs)

| # | Job Customers Care About | Measured Promise | Source |
| --- | --- | --- | --- |
| **SLO-1** | Proposal package generation (`Brief → Draft Package`) | **99%** of accepted brief jobs finish and return a reviewable draft or clear error within **5 minutes** | `usage_events` (`duration_ms`, `status`) |
| **SLO-2** | Approval link delivery & state transition | **99.5%** of valid signed approval links record the decision inside `DSoR` within **30 seconds** | `DSoR` audit timestamps |
| **SLO-3** | Tenant isolation & draft safety | **100%** — zero cross-tenant leaks and zero unapproved `draft` KSoR citations | CI gate + `search_documents` logs |

## Symptom Alerts (What Wakes the Founder)
1. **Proposals running late:** >2% of jobs in a 15-minute window stay pending past **5 minutes**.
2. **Approvals failing:** ≥2 consecutive valid approval-link submissions fail to persist in `DSoR` within **30 seconds**.
3. **Effective cost spike:** 24-hour rolling average model cost/job jumps **>2×** above baseline (`$0.02`/job synthetic baseline).
4. **Search abstention collapse / leak signal:** Any cross-tenant canary match (`0` tolerance) or sudden jump in `FILTER_UNAVAILABLE_FAIL_CLOSED` blocks.

*Non-alerts (intentionally suppressed):* single transient retry absorbed by Workflow, isolated CPU spike with normal job latency.

## OTel Trace Export & Retention Note
- Once wired live, OpenTelemetry traces exported from `CorrelationTracer` follow `venture/product/docs/stores.md` Store #8 (**ID-only metadata, zero raw client text**, **30-day auto-expiry retention cap**).
