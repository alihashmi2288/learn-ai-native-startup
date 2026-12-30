# Learning Improvement Report — ScopeBrim (`venture/product/docs/learning-report.md`)

> **Honest status (`2026-12-30`):** ScopeBrim has **`0` live pilot assignments** and **`0` live dreaming runs** today. Real autonomy & payback metrics below stay **`[PENDING LIVE PILOT ASSIGNMENTS]`** — zero invented before/after percentages!

## Before vs. After (Measured Scope Only)

| Measure | Before | After | Assignments Measured |
| --- | --- | --- | --- |
| Verified autonomy rate | `[PENDING]` | `[PENDING]` | `n = 0` live assignments |
| Cost per assignment | `[PENDING]` | `[PENDING]` | `n = 0` live assignments |
| Milestone schedule / date arithmetic (`calculateMilestoneSchedule`) | LLM reasoning call (variable cost, risk of rounding drift) | **`$0.00` model cost (`modelCalls: 0`, exact minor units & UTC dates)** | Offline verified (`test/learning/releases.test.ts`) |
| Learning spend cap (per company/month) | — | **`$2.00/mo`** cap + stop after **`3`** consecutive empty dreams | Configured (`LearningBudgetTracker`) |

## Did Learning Pay for Itself? (Book Section 37.5 Check — Not a Constant)
- **Book reference:** Section **37.5 (*Is learning worth it?*)** — evaluates whether measured operational savings exceed monthly learning spend.
- **Exact payback formula:**
  `netSavingsUsd = ((costPerAssignmentBeforeUsd − costPerAssignmentAfterUsd) × assignmentsCount) + ((qaMinBefore − qaMinAfter) / 60 × reviewerHourlyCostUsd × assignmentsCount) − learningSpendUsd`
- **Status:** **`[PENDING FIRST FULL PILOT QUARTER — n = 0 live assignments]`**. Report verified autonomy rate, cost/assignment, and learning spend side by side once real data arrives.
