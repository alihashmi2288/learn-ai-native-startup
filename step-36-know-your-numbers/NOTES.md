Done when: ScopeBrim computes monthly Contribution I and II per anonymized customer and worker (with the Step 31 privacy-filter Container as its own line), reconciles against provider bills (flagging >5% variance), runs sensitivity across review rate/model mix/context length, calculates 50% and 70% margin price floors, and documents CAC/LTV/payback formulas honestly with `0` fabricated customer or bill figures.

**Waiting on time:** First real paid pilot month and monthly provider bill reconciliation (Cloudflare, Neon, Paid-tier Gemini). Nothing about live customer bills or paid cohorts is estimated or back-dated early.

# Step 36 — Know Your Numbers

## What I built

- **`venture/product/reports/contribution.ts`** — `buildContributionStatement()` (anonymized `companyId` / `workerId`, Step 31 privacy-filter Container as its own line), `reconcileWithBills()` (`>5%` variance flag), `calculatePriceFloor()` (`directCost / (1 - margin)`), and `calculateAcquisitionMetrics()` (LTV from **contribution**, never revenue; returns `INSUFFICIENT_DATA` safely when `customersWon === 0`).
- **`venture/product/reports/sensitivity.ts`** — sweeps review minutes (`0`, `2`, `5`, `10`), model mix (`free`, `economy`, `frontier`), and context length (`1×`, `2×`, `4×`); proves `review_minutes` is the biggest lever (`99%` of direct cost at 5m QA).
- **`venture/product/test/reports/contribution.test.ts`** — 4 Vitest tests verifying Contribution I/II math, bill reconciliation, price floors (`$4` @ `60%` = `$10.00`), CAC/LTV/payback, and sensitivity lever ranking.
- **`venture/docs/unit-economics.md`** — pre-launch actuals (`0` paying customers, `$0.00` billed spend), sensitivity table, `50%` & `70%` floors, and honest `[PENDING]` live reconciliation/cohort lines.
- **`venture/docs/decision-log.md`** — logged `$4.00/job` self-serve-only margin decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend):** `npm run typecheck` (`0` errors), `npm test` (**84/84 passed** across **18 test files**, `4.01s`), and `check.py secrets`/`people` (**`0` exceptions** across all 6 files).
- **Pending live pilot data:** Real Cloudflare/Neon/Gemini bill reconciliation and real-customer CAC/LTV/payback (`n=0` paying customers today).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Tested Contribution I/II & bill reconciliation | 9.2/10 (A) | `contribution.ts` + privacy Container line + `>5%` flag verified in unit tests |
| Sensitivity & price floors | 9.2/10 (A) | Proves review minutes dominate (`99%`); `$4.00` self-serve vs. `$4.04`/`$6.73` QA floors |
| Honest pre-launch actuals | 9.2/10 (A) | `0` fake bills, `0` fake customers, `INSUFFICIENT_DATA` disclosed plainly |
| Live bill reconciliation | Incomplete (honest) | `[PENDING FIRST PAID PILOT MONTH]` |

## What I would do differently

- Log actual founder QA minutes on the very first 5 pilot proposals so `reviewMinutes` stops relying on assumptions.

## Practice Questions

Practice: 9 of 10 (Math checks: Q1 C1 = `$480` / C2 = `$400`; Q2 floor = `$4 / 0.40 = $10`; Q3 CAC = `$1,500`, payback = `3 months`)
Missed: Q10 (answered B, correct **A**: `2` build statement → `3` reconcile with bills → `4` run sensitivity → `1` set price floor) — **Domain 7, Unit Economics, Pricing and Growth (`7.2 Unit Economics`)**.

## Reflection

- What I learned: Unit economics have to come from real per-job usage rows reconciled against actual provider bills—not pre-launch estimates or blended averages that hide losing accounts. Separating Contribution I (after direct model/runtime and review time) from Contribution II (after platform costs), setting price floors with margin math (`cost / (1 - margin)`), defining LTV from contribution rather than revenue, and running sensitivity checks show whether review minutes—not token price—are the real margin lever.
- What was hard, and how I got past it: Keeping Step 36's numbers completely honest while ScopeBrim still has zero paying pilot customers and $0 billed on the Gemini free tier—I kept modeled/synthetic runs (`$0.00764` Step 13 vs. `$0.01164/job` Step 18 guard rate) clearly separated from measured customer statements, flagged actual provider bills and live CAC/payback/LTV figures as pending real pilots, and focused the sensitivity check on human review minutes without losing quality.
- What I will learn next on my own: Reconciling ScopeBrim's first real monthly Cloudflare, Neon, and Paid-tier Gemini bills against `UsageLedger` rows once pilot agencies go live, checking per-company C1/C2 so no account sits negative unnoticed, and updating the price floor from measured review minutes.
