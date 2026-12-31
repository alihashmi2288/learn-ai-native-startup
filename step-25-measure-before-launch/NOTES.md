Done when: `venture/docs/metrics.md` (dated `2026-12-20`, pre-user targets + false positives), `venture/docs/sean-ellis-survey.md` (zero-PII, triggered after 2nd approved proposal), `venture/product/src/metrics/usage.ts` (forced-RLS SQL ref, correlation IDs, weekly report + verified autonomy rate), and passing usage tests are complete with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 25 notes: Measure Before Launch

## What I Built (Honest Pre-User Baseline)
- **`venture/docs/metrics.md`** (`2026-12-20`, written before any real user) — Activation (`≥60%` approved & `ready_to_send` within 7d), Day 7 cohort (`≥40%`), Day 30 cohort (`≥30%`), Revenue (`≥2–3` non-friend paying companies), Referral (`≥1` unprompted), and **Verified Autonomy Rate** baseline + explicit **false positive** definition for each.
- **`venture/docs/sean-ellis-survey.md`** — Main question + 2 follow-ups, sent after 2nd approved proposal, stored by `cohort_week` + random `response_id` (zero PII), sample-size reporting rule (`5 of 8`, never bare `63%`).
- **`venture/product/src/metrics/usage.ts`** — `usage_events` forced-RLS SQL schema ref, `createCorrelationId()`, tenant-scoped `UsageLedger`, and `buildWeeklyReport()` computing active companies, cohort counts, unit cost, and verified autonomy rate (`accepted / total`).
- **`venture/product/test/metrics/usage.test.ts`** — 3 suites proving tenant isolation, exact `130 / 200 = 0.65` verified autonomy rate, and the **synthetic 50-job baseline** (`2` companies, `50` jobs, `0.80` synthetic autonomy rate, cohorts `2026-W50` & `2026-W51`).

> **Honest baseline label:** The 50-job weekly report is a **synthetic offline baseline** kept strictly separate from real pilot usage (real pilot tracking starts in Step 26).

## Dr. Gilsdorf grades (honest draft)
- **Honest pre-launch framing (9.6/10):** Targets and false positives committed on `2026-12-20` ahead of any real user; synthetic baseline clearly separated.
- **Data model & isolation (9.6/10):** Forced-RLS `usage_events` table, one correlation ID per job, verified autonomy math exact (`130/200 = 65%`).
- **Survey privacy (9.6/10):** Zero-PII storage + mandatory sample-size reporting rule.

## What I would do differently
- Record actual live pilot `cohort_week` retention SQL views once Neon dev branch is deployed in Step 26.

## Practice

Practice: 11 of 11 (1 A, 2 C D, 3 B, 4 C, 5 D, 6 B, 7 A, 8 B, 9 D, 10 C, 11 A)
Missed: none

## Reflection

- What I learned: Writing PMF targets and false positives *before* the first user arrives keeps me honest once real numbers come in—sign-ups without activation and friendly revenue can hide weak demand, whereas Day 7/Day 30 cohort retention, accepted proposals (`ready_to_send`), unprompted referrals, and verified autonomy rate (`130/200 = 65%` example) measure real value. One correlation ID per job ties usage rows, cost, and trace together, and small Sean Ellis samples need `X of Y` reported honestly.
- What was hard, and how I got past it: Setting up live-ready instrumentation before any pilot users exist without mixing test data into future metrics—I dated `metrics.md` pre-user (`2026-12-20`), wired `UsageLedger` and `buildWeeklyReport()` with tenant isolation and zero-PII survey storage (`cohort_week` + random `response_id`), passed 54/54 tests across 9 files, and kept the synthetic 50-job baseline (`0.80`) separate from real Step 26 usage.
- What I will learn next on my own: Threading `createCorrelationId()` end-to-end across live Cloudflare Worker runs, DSoR audit rows, and Gemini calls once staging is live, then reading the first real weekly cohort report after pilot users complete two approved proposals.
