Done when: `venture/toolkit/calculate-scope-quote/` has a one-page `SPEC.md` with 8 cases, `quote.test.ts` committed **before** `quote.ts`, all 8 tests passing with zero test edits, an honest `REVIEW.md` naming real gaps caught, my practice score recorded, and `step-03-done` tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 03 notes: Code You Can Direct

## What I did

- Built `venture/toolkit/calculate-scope-quote/` for **ScopeBrim** using the strict **spec → failing tests commit → implementation → checklist review** workflow:
  1. Wrote `SPEC.md` (signature, 7 rules, 8 normal & awkward cases) and `quote.test.ts` (8 Vitest tests).
  2. Ran `npm test` and confirmed failure before `quote.ts` existed (`Cannot find module './quote.ts'`).
  3. Committed the spec and failing tests **first** (`0520c3c`: `step-03: spec and failing tests for calculateScopeQuote`, 5 files: `SPEC.md`, `package-lock.json`, `package.json`, `quote.test.ts`, `tsconfig.json`).
  4. Implemented `quote.ts` strictly against `SPEC.md` without modifying a single line of `quote.test.ts`.
  5. Verified `npm run typecheck` (0 errors) and `npm test` (**8/8 passed** in 7ms).
  6. Wrote `REVIEW.md` using the Step 3 checklist, catching real gaps (untested `INVALID_DAYS`, `INVALID_TAX_RATE`, `NaN`/`Infinity`, negative discount branches, missing runtime Zod validation, and IEEE-754 `Math.round(1.005 * 100) / 100 === 1` rounding edge case).

## Dr. Gilsdorf grades

- **Spec & tests-first discipline (9.7/10):** Git commit `0520c3c` proves `SPEC.md` and failing `quote.test.ts` preceded `quote.ts`; `quote.test.ts` was never altered to make code pass.
- **Correctness & review honesty (9.5/10):** 8/8 tests pass with 0 TS errors, and `REVIEW.md` honestly surfaces 4 untested error branches plus the IEEE-754 `1.005` rounding pitfall and runtime Zod 4 gap instead of claiming perfection.
- **Clarity & safety (9.5/10):** Clean strict TypeScript with discriminated union return type; zero secrets, zero PII, zero network calls.

## What I would do differently

- Add tests for **every** error code in the union (`INVALID_DAYS`, `INVALID_TAX_RATE`, `NaN`/`Infinity`, negative discount) right in the initial tests-first commit, and specify integer minor units or exact decimal strings instead of `Math.round(n * 100) / 100` for money.

## Practice

Practice: 10 of 10 (1 A, 2 B, 3 C D, 4 D, 5 A, 6 B, 7 C, 8 A, 9 D, 10 C)
Missed: none

## Reflection

- What I learned: Committing `SPEC.md` and failing tests (`quote.test.ts`, commit `0520c3c`) before writing `quote.ts` keeps the agent honest—passing tests mean nothing if the test expectations were quietly changed or awkward cases were left out of the spec.
- What was hard, and how I got past it: Spotting edge cases that passing happy-path tests still miss (like `INVALID_DAYS`, `INVALID_TAX_RATE`, `NaN`, and `Infinity`)—I handled it by automating the typecheck/tests first and reserving `REVIEW.md` for judgment checks against the spec.
- What I will learn next on my own: How to write tighter spec edge-case tables before coding so future ScopeBrim features (multi-currency rounding, milestone totals, and exclusions) catch bugs at the test stage rather than in manual review.
