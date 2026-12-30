# Enterprise Service Levels (SLA Draft) — ScopeBrim (`venture/docs/enterprise/service-levels.md`)

> **Rule:** Promise **only** service levels backed by measurements in `venture/product/docs/service-levels.md` and `venture/product/docs/load-report.md`. Never claim `100%` uptime or copy a competitor's contract.

## Current Measurement Status (Honest Check)

| Metric / Target | Source Document | Supported by Live Production Measurements? | Status & Remedy If Contracted Later |
| --- | --- | --- | --- |
| **Proposal draft generation (`99%` within `5 min`)** (`SLO-1`) | `venture/product/docs/service-levels.md` | **NO — `[PENDING live staging/prod usage_events]`** | Offline target only. **Remedy once live-backed:** 10% monthly base-fee credit via `BillingLedger` if monthly attainment `< 99%` (excluding upstream model outage disclosed on `status-page.md`). |
| **Approval link persistence (`99.5%` within `30 sec`)** (`SLO-2`) | `venture/product/docs/service-levels.md` | **NO — `[PENDING live Neon/Workers timestamps]`** | Offline target only. **Remedy once live-backed:** 10% monthly base-fee credit via `BillingLedger` if monthly attainment `< 99.5%`. |
| **Tenant isolation & zero draft-rule citations (`100%` target, `0` leaks)** (`SLO-3`) | `load-report.md` (`0` leaks across `200` offline jobs) + CI cross-tenant suite | **PARTIAL — offline CI verified; live Neon RLS staging check `[PENDING]`** | Architectural guarantee verified on every CI push (`all-stores.test.ts`). **Remedy:** immediate `SEV-0` containment + full affected-month credit + written incident report. |
| **200-job burst latency (`203ms`)** | `load-report.md` | **NO — local in-memory simulation ONLY** | **FLAGGED: DO NOT quote `203ms` in any customer SLA.** First expected live bottleneck is Neon Postgres connection limits (`-pooler` / Hyperdrive test pending). |
| **Monthly availability (`99.5%` uptime)** | Not measured yet | **NO — `0` live production days measured** | **FLAGGED: NOT OFFERED contractually yet** until ≥30 consecutive days of live staging/prod monitoring confirm attainment. |

## Credit & Remedy Mechanics
- Remedies apply **only** as append-only credits recorded in `BillingLedger` (Step 37) — usage history is never deleted.
- Maximum aggregate SLA credit per billing month: **25% of monthly base fee** (excluding `SEV-0` breach remedies negotiated individually).
- **No `100%` uptime promise** is offered to any buyer.
