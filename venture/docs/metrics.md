# Pre-Launch Metrics & False Positives — ScopeBrim (`venture/docs/metrics.md`)

> **Date written:** `2026-12-20` (**before any real pilot user arrives** — committed ahead of Step 26 so targets cannot be bent after seeing data).

## 1. Targets & False Positives

| Metric | Definition (Exact Event) | Pilot Target (Step 26–27) | What a False Positive Looks Like |
| --- | --- | --- | --- |
| **Activation** | First real/redacted brief turned into a **proposal approved and marked `ready_to_send`** (not just sign-up or tour) | **≥ 60%** of onboarded pilot companies within 7 days | 20 sign-ups or OAuth connects that never generate and approve a single proposal |
| **Retention (Day 7 cohort)** | Activated companies returning to run a **2nd proposal** within 7 days (by weekly cohort) | **≥ 40%** of activated cohort | High total active users inflated by new sign-ups while Week 1 cohort silently churns |
| **Retention (Day 30 cohort)** | Activated companies still generating & approving proposals in Week 4 (by weekly cohort) | **≥ 30%** of activated cohort | Praise calls ("love the idea!") with zero Week 4 logins or proposals |
| **Revenue** | Non-friend, non-relative companies paying **real money** (`$4/proposal`, `$20/mo` solo, or `$79–$99/mo` Team Tier) | **≥ 2–3 paying companies** (unsubsidized) | A friend paying `$20` to be supportive, or free trials counted as "customers" |
| **Referral** | Existing active customer referring another freelancer/agency **without being asked or paid** | **≥ 1 unprompted referral** in first 10 pilots | Likes/shares on LinkedIn or compliments from peers who never send a real brief |
| **Verified Autonomy Rate** | `acceptedWithoutCorrection / totalCompletedJobs` (baseline tracked from Day 1) | Baseline measured in Step 26; **≥ 70%** target by Scale | Counting drafts skipped/abandoned as "accepted", or hiding manual edits |

## 2. Guardrail Rules
- Always report small-sample ratios with the sample size (e.g., `5 of 8`, never a bare `62.5%`).
- Separate **synthetic baseline runs** (Step 25) from **real pilot usage** (Step 26+) — never mix them.
- **Correlation ID wiring note:** `createCorrelationId()` and `UsageLedger` are built and unit-tested in `src/metrics/usage.ts` (Step 25); end-to-end threading across live `durable-worker.ts`, `proposal-workflow.ts`, and `door.ts` calls is a Step 26 pre-user live-deploy task.
