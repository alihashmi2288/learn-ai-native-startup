# Launch Gate Evaluation — ScopeBrim (`venture/docs/launch-gate.md`)

> **Decision (`Who decided: Me`, `2026-12-29`):** **`STAY IN LAUNCH / HOLD`** — do **NOT** claim Scale readiness yet. Engineering and operating-system foundations are built and tested (`98/98` tests across `24` files at Step 42; now **`131/131` locally across `35` files** as of `2026-12-31`, CI skips live Neon without `DATABASE_URL`), **and live Neon PITR restore, live OAuth 2.1 + ChatGPT execution, and `10/10` real discovery interviews are complete — but real paying pilots, live Cron deploy, partner incident drill, and measured CAC/LTV are still missing**.
> **Second-AI independent review:** **COMPLETED (`2026-12-31`, ChatGPT independent session)** — see [second-ai-review.md](./second-ai-review.md) §5 *(warns against "founder-process theatre"; endorses `HOLD`)*.

## Three-Part Launch Exit Test

| Part | Verdict | Evidence For | Evidence Against (Honest Gaps) |
| --- | --- | --- | --- |
| **1. Repeatable growth & known unit economics** (Steps 36 & 41) | **NOT PASSED YET** | `contribution.ts`, `sensitivity.ts`, `outreach-schedule.ts`, 3 pre-registered experiments, gross-margin floors (`$0.04`/`$0.07` self-serve vs. `$4.04`/`$6.73` QA) | `0` paying customers, `0` real outreach sends, `0` real provider bills reconciled, `CAC = INSUFFICIENT_DATA` |
| **2. Product holds production load** (Step 35) | **PARTLY PASSED (live Neon PITR & 200-tx load PASS)** | `CorrelationTracer` allowlist, 200-tx live Neon PG18 load (`0` leaks), live Neon Console PITR restore drill (`restore-drill.md`), live OAuth 2.1 + ChatGPT execution (`chatgpt.png`), 3 SLOs, 5-incident runbook, `status-page.md` | Live partner incident drill & external human security review still `[PENDING]` |
| **3. Operations run without the founder** (Step 42) | **PASSED (design & offline)** | `founder-audit.md`, `cadence.md`, `spec-template.md`, `bug-triage.md`, automated `weekly-brief.ts` tested | Live Cloudflare Cron Trigger deploy pending staging setup |

## Strongest Case Against Proceeding to Scale
Moving to **Scale** with `0` paying customers, `0` signed pilots, `0` live outreach experiments, and `0` live partner incident drills would burn time and money amplifying an unvalidated funnel. Staying in **Launch / HOLD** keeps spend at `$0–$20/mo` while focusing exclusively on signing 2 real pilots (`Step 26`) and running Experiment 01 (`50` compliant firms, `Step 41`).

## Reversal Criteria (What Moves ScopeBrim to Scale)
1. **≥2–3 non-friend paying companies** meeting Step 25 retention targets (`≥40%` D7, `≥30%` D30) with reconciled provider bills & real positive C1/C2.
2. **Completed Experiment 01** yielding measured, repeatable `CAC < LTV` (including founder time).
3. **Live staging 10× burst**, **Neon PITR restore drill**, **partner incident drill**, and **external human security/legal review** all completed and logged.
