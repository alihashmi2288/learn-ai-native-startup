# Operating Cadence — ScopeBrim (`venture/docs/operations/cadence.md`)

> Fits a solo founder at **`15–20 hrs/week`** so work moves by rhythm instead of inbox emergencies.

| Day | Ceremony / Output | Owner |
| --- | --- | --- |
| **Monday `08:00 UTC`** | Planned automated `weekly-brief.ts` brief (SLO, C1/C2, funnel, biggest mover, threshold alerts — **`[PENDING live Cron deploy]`**) | Planned Cron Trigger |
| **Monday (30 min)** | Sprint planning: pick at most **2–3 scoped items** that have a completed `spec-template.md` | Founder |
| **Tue–Thu** | Focused build/test blocks (no spec = coding agent does not build!) + approved outreach batch | Founder + Coding Agent |
| **Friday (30 min)** | Review: check CI green, update `decision-log.md` & `unit-economics.md` if numbers moved, prep next week | Founder |
| **Monthly (1st Mon)** | Run `generateMonthlyAccessReview()` + bill reconciliation (`reconcileWithBills()`) + retention check | Automated report → Founder sign-off |

- **Sprint length:** **1 week** (fast feedback inside pre-launch / early pilot phase; extend to 2 weeks only once team grows past 2 builders).
