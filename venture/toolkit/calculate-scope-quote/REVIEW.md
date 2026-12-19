# Review: `calculateScopeQuote` (`quote.ts`)

Reviewed against [`SPEC.md`](SPEC.md) and [`quote.test.ts`](quote.test.ts) after all 8 tests passed on the first run.

## Review Checklist

1. **Does the code do only what the spec says?**
   - Yes. `quote.ts` validates the exact 7 error codes (`EMPTY_MILESTONES`, `DUPLICATE_MILESTONE_ID`, `CURRENCY_MISMATCH`, `INVALID_AMOUNT`, `INVALID_DAYS`, `INVALID_DISCOUNT`, `INVALID_TAX_RATE`), computes `subtotal`, `discountApplied`, `taxableAmount`, `taxAmount`, `total`, and `totalDays`, and returns no extra fields or side effects.
2. **Did the AI change, skip, or delete any test to make it pass?**
   - **No.** `quote.test.ts` was committed first in commit `0520c3c` (`step-03: spec and failing tests for calculateScopeQuote`) and remains untouched (`git diff 0520c3c -- quote.test.ts` is empty).
3. **Is any case or rule in the spec untested?**
   - **YES — real gaps caught by this review:**
     - `INVALID_DAYS` (e.g., `days: 0`, `-2`, or `1.5`): implemented in `quote.ts`, **no test in `quote.test.ts`**.
     - `INVALID_TAX_RATE` (e.g., `taxRatePercent: -5` or `120`): implemented in `quote.ts`, **no test in `quote.test.ts`**.
     - `NaN` / `Infinity` inputs (amount, discount, tax rate): guarded with `Number.isFinite(...)`, **no test in `quote.test.ts`**.
     - Negative discount (`discountAmount: -50`): guarded with `discount < 0`, **no test in `quote.test.ts`**.
4. **What happens with empty input, a wrong type, or a huge list?**
   - Empty `milestones: []` returns `{ ok: false, error: "EMPTY_MILESTONES" }`.
   - Wrong runtime types (e.g., `null` or string amounts if called from untyped JSON) are only protected by TypeScript compile-time types — in production (Step 17+), inputs must be validated at runtime with **Zod 4**.
   - Huge lists run in $O(n)$ time and $O(n)$ memory (for the `seenIds` `Set`).
5. **Is there anything I can't explain (or a subtle bug the tests miss)?**
   - **Real subtle gap caught — floating-point rounding (`round2`):** `SPEC.md` specifies `Math.round(n * 100) / 100`. In JavaScript IEEE-754 floating point, `1.005 * 100 === 100.49999999999999`, so `round2(1.005)` returns `1` instead of `1.01`. For the founder's production billing core (Step 17+/37), money should be represented as integer minor units (cents/fils/paisa) or exact decimal strings rather than binary floats.
   - **Real subtle gap caught — unrounded `discount > subtotal` check:** `discount` is compared against rounded `subtotal` *before* `discountApplied` itself is rounded, so a fractional discount like `subtotal + 0.004` is rejected (good/safe), while a `subtotal` accumulated from floating-point sums like `0.1 + 0.2` is safely rounded first before comparison.

## Decision on Fixes

- Per Step 3's rule, I **did not modify `quote.test.ts` or `quote.ts` silently** during review. I recorded these exact gaps here so the tests-first history stays honest; in the MVP core (Step 17+), ScopePilot will add Zod 4 runtime schemas, tests for every error branch (`INVALID_DAYS`, `INVALID_TAX_RATE`, `NaN`/`Infinity`, negative discount), and integer minor-unit/exact-decimal arithmetic.
