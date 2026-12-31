# Launch Gate Evaluation — ScopeBrim (`venture/docs/launch-gate.md`)

> **Decision (`Who decided: Me`, `2026-12-29`, updated `2026-12-31`):** **`STAY IN LAUNCH / HOLD`** — do **NOT** claim Scale readiness yet. Engineering, unified MCP SDK v2 + `createMcpHandler` + interactive MCP Apps (`v0.2.1` live on staging & prod), 9-table Neon PG18 Forced RLS, live PITR restore, `30×` live Worker burst, `9/9` automated staging red-team probe, `10/10` real discovery interviews, and `30/50` real Instagram outbound DMs (`~6.5–7.5` founder hrs logged) are verified (`129/129` tests across `35` files; `0` `work-checker rules` exceptions) — **but `0` paying pilots, remaining `20/50` DMs, live partner incident drill, and measured positive CAC/LTV are still missing**.
> **Second-AI independent review:** **COMPLETED (`2026-12-31`, ChatGPT independent session)** — see [second-ai-review.md](./second-ai-review.md) §5 *(warns against "founder-process theatre"; endorses `HOLD`)*.

## Three-Part Launch Exit Test

| Part | Verdict | Evidence For | Evidence Against (Honest Gaps) |
| --- | --- | --- | --- |
| **1. Repeatable growth & known unit economics** (Steps 36 & 41) | **NOT PASSED YET** | `contribution.ts`, `sensitivity.ts`, `outreach-schedule.ts`, 3 pre-registered experiments, `30/50` real Instagram DMs sent (`5` replies, `4` suppressed, `1` positive `LEAD-07` demo unreviewed; `~6.5–7.5` founder hrs = `~$105` implied @ `$15/hr`), gross-margin floors (`$0.04`/`$0.07` self-serve vs. `$4.04`/`$6.73` QA) | `0` paying customers, `0` calls booked, `20/50` DMs + `10` follow-ups still pending, `0` real provider bills reconciled, `CAC = INSUFFICIENT_DATA` (`~$105` unrecovered founder time) |
| **2. Product holds production load** (Step 35) | **PARTLY PASSED (live Neon PITR, 200-tx DB load & 30× Worker burst PASS)** | `CorrelationTracer` allowlist, `200`-tx live Neon PG18 load (`0` leaks), `30×` concurrent live Worker burst (`30/30` `200 OK`, p95 `1,335ms`), live Neon Console PITR restore drill (`restore-drill.md`), `9/9` live automated staging red-team probe, 3 SLOs, 5-incident runbook, `status-page.md` | Live partner incident drill, hosted status-page URL, live Promptfoo LLM red-team (`ANTHROPIC_API_KEY`), & external human security review still `[PENDING]` |
| **3. Operations run without the founder** (Step 42) | **PARTLY PASSED (design, tests & cron trigger declared)** | `founder-audit.md`, `cadence.md`, `spec-template.md`, `bug-triage.md`, automated `weekly-brief.ts` tested, Monday `08:00 UTC` Cron Trigger declared in `cloudflare.config.ts` & `src/index.ts` | Live `v0.2.1` Cron execution log on real pilot rows still `[PENDING]` |

## Strongest Case Against Proceeding to Scale
Moving to **Scale** with `0` paying customers, `0` signed pilots, an incomplete Experiment 01 (`30/50`, `0` booked calls), and `0` live partner incident drills would burn time and money amplifying an unvalidated funnel. Staying in **Launch / HOLD** keeps spend at `$0–$20/mo` while focusing exclusively on finishing Experiment 01 (`50/50`), signing 2 real pilots (`Step 26`), and running real agency briefs.

## Reversal Criteria (What Moves ScopeBrim to Scale)
1. **≥2–3 non-friend paying companies** meeting Step 25 retention targets (`≥40%` D7, `≥30%` D30) with reconciled provider bills & real positive C1/C2.
2. **Completed Experiment 01 (`50/50` + 2-day follow-ups + final founder-hour total)** yielding measured, repeatable `CAC < LTV`.
3. **Partner incident drill**, **hosted status page**, **live Promptfoo red-team**, and **external human security/legal review** all completed and logged.
