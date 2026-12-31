Done when: ScopeBrim freezes approved lessons into immutable releases gated by Step 31's privacy canary suite, routes ~10% of one company's assignments to the canary (never another company's), auto-rolls back regressions and supports 1-step manual rollback, enforces a monthly learning budget with 3-empty-dream stop rule, replaces repeated milestone/date arithmetic with a zero-model typed tool, and tracks before/after learning ROI honestly.

# Step 44 — Releases and Typed Tools

## What I built (inside `venture/product/`)

- **`docs/typed-tools/calculate-milestone-schedule.md` & `src/tools/milestone-schedule.ts`** — founder-approved (`Who decided: Me`) zero-model typed tool (`modelCalls: 0`) computing exact integer minor-unit splits (remainder on last milestone) and exact UTC `YYYY-MM-DD` due dates. Currently **held standalone** pending live wiring into `TOOL_REGISTRY` (`registry.ts`) so Step 29 role contracts and Step 34 OpenAPI/evals remain intact.
- **`src/learning/releases.ts`** — `ReleaseManager` (deep-frozen `Object.freeze` manifests including `candidateIds`, blocked if Step 31 privacy canary OR Step 43 eval gate fails, deterministic `10%` per-company canary, automatic rollback w/ `triggerMetric` + `targetVersion`, 1-step manual rollback) + `LearningBudgetTracker` (`$2.00/mo` cap + stop after `3` consecutive empty dreams).
- **`test/learning/releases.test.ts`** — 3 Vitest tests covering deep immutability, privacy-canary & eval-gate blocks, cross-company canary wall, auto/manual rollback, budget/empty-dream stop rules, and typed tool edge cases (indivisible `$100.01`, leap-year `2024-02-29`, negative/empty inputs).
- **`docs/learning-report.md`** — honest before/after ROI table (`n = 0` live assignments; live autonomy & cost payback `[PENDING]`).
- **`venture/docs/decision-log.md`** — logged Step 44 canary/rollback/budget/typed-tool decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend — local/offline simulation ONLY, `n = 0` live assignments):** `npm run typecheck` (`0` errors), `npm test` (**105/105 passed** across **26 test files**, `8.56s`), and `check.py secrets`/`people` (**`0` exceptions** across all 8 files).
- **Pending live pilot data:** Live canary comparison, measured verified autonomy rate & cost/job before vs. after, and live `37.5` payback verdict (`n = 0` real pilot assignments today).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Immutable releases, canary & rollback | 9.2/10 (A) | `Object.freeze`, Step 31 canary block, ~10% per-company routing, auto/manual rollback |
| Zero-model typed tool & learning budget | 9.2/10 (A) | `modelCalls: 0`, exact minor units & UTC dates, `$2.00/mo` cap + 3-empty-dream stop |
| Live before/after learning report | Incomplete (honest) | `[PENDING FIRST FULL PILOT QUARTER]` |

## What I would do differently

- Wire `calculateMilestoneSchedule` directly as a registered tool inside `TOOL_REGISTRY` once Step 45+ refactors the core tool surface.

## Practice Questions

Practice: 10 of 10 (Domain 4 — 4.13 Improving the Worker Safely; Q10 order: `4` pass the evaluation gate → `2` freeze an immutable release → `1` canary on a share of assignments → `3` full rollout, or rollback)
Missed: none

## Reflection

- What I learned: Passing the evaluation gate isn't enough to trust a lesson on every job—each change needs to be frozen into an immutable, numbered release manifest, rolled out as a small canary (~1 in 10 assignments) to limit harm while measuring impact, and reverted in one step with the reason recorded if autonomy drops or cost spikes. Deterministic math and date work belong in founder-approved typed tools with zero model calls, and learning budgets need both a spend cap and stop rules while reporting autonomy, cost per assignment, and learning spend together.
- What was hard, and how I got past it: Building release discipline, typed tools, and ROI reporting honestly with zero live dreaming runs or real pilot assignments yet—I implemented `calculate-milestone-schedule` (`modelCalls: 0`), `ReleaseManager` with privacy-canary blocking, deterministic `10%` per-company canaries, rollback hooks, and `LearningBudgetTracker` (`$2.00/mo` cap, stop after `3` empty dreams), passed `105/105` tests across `26` files offline, and kept `learning-report.md` honestly at `n = 0` / `[PENDING]`.
- What I will learn next on my own: Running live canary releases on real ScopeBrim pilot assignments once paying agencies exist, measuring actual autonomy gains, cost per assignment, and learning spend against the payback target, and turning more repeated deterministic calculations into founder-approved typed tools.
