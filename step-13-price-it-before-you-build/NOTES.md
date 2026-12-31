Done when: `venture/toolkit/cost-model/` has `SPEC.md`, `model.ts`, and passing `model.test.ts` (including negative Contribution I below cost and `measured | quoted | guessed` labels on every input); `venture/docs/first-price.md` sets a draft price per result, computes Contribution I and a `0.5×`/`2×` sensitivity table, and names the #1 line that matters most (human review minutes); decision is logged; my practice score and reflection are recorded; and `step-13-done` is tagged and pushed.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 13 notes: Price It Before You Build

## What I did

- Built [`venture/toolkit/cost-model/`](../venture/toolkit/cost-model/) (`SPEC.md`, `model.ts`, `model.test.ts`, strict TypeScript + Vitest):
  - Breaks 1 ScopeBrim accepted proposal into `scope_risk_triage`, `scope_draft` (`548` input tokens **measured** from Step 2 `trace.json`), `calculate_scope_quote` (code = `$0.00` **measured**), `followup_draft`, runtime, and human review minutes.
  - Labels every input `measured`, `quoted`, or `guessed` — **zero fake `INT-XX` quotes invented** (Step 12 is still `0 / 10` real calls).
  - Stress-tests paid Sonnet-class pricing (`$3/M` in, `$15/M` out) rather than hiding behind free-tier `$0`.
- Wrote [`venture/docs/first-price.md`](../venture/docs/first-price.md): draft **`$4.00 / accepted proposal`** (`$20/mo` for 5), Contribution I **`$1.98/job` (`49.5%`)** at 5 min QA, and sensitivity table showing **human review minutes is `99.0%` of direct cost** — doubling review from 5 to 10 min flips Contribution I **negative (`-$0.0194/job`)**!
- Logged the draft pricing decision in `venture/docs/decision-log.md` (`Who decided: Me`).

## Dr. Gilsdorf grades

- **Unit-economics clarity & code tests (9.7/10):** Hand-worked test matches formula exactly, negative-contribution test passes, sensitivity isolates one line at a time, and every assumption carries an honest evidence label.
- **Honesty about missing interviews (9.6/10):** Zero fabricated `INT-XX` quotes; uses competitor anchors from `market.md` and real Step 2 `trace.json` token counts while marking guesses openly.
- **Sensitivity insight (9.6/10):** Clearly proves the fork between self-serve software (`~$0.02/job` variable cost) and done-for-you QA (`$15–$25+` required).

## What I would do differently

- Time actual self-serve vs. reviewed proposal checks on the Step 14 prototype so `reviewMinutesPerJob` moves from `guessed` to `measured`.

## Practice

Practice: 11 of 11 (1 A, 2 B D, 3 C, 4 B, 5 A, 6 C, 7 D, 8 B, 9 C, 10 A, 11 A)
Missed: none

## Reflection

- What I learned: Pricing before building turns vague optimism into unit economics—modeling one accepted ScopeBrim proposal as tested code (`model.ts` + `model.test.ts`) exposed that human QA (99.0% of direct cost) drives Contribution I far more than tokens, and doubling review from 5 to 10 minutes flips it negative (-$0.0194/job).
- What was hard, and how I got past it: Keeping every input honest while real customer interviews are still pending—I labeled each line strictly as `measured`, `quoted`, or `guessed` (using 548 measured input tokens from Step 2 `trace.json` and $0.00 deterministic code for `calculate_scope_quote`) with zero fake `INT-XX` quotes.
- What I will learn next on my own: Replacing the `guessed` review minutes and willingness-to-pay inputs with timed prototype QA runs and real quotes from freelancer/agency interviews, then re-running `model.ts` to test whether $4.00 per accepted proposal ($20/mo for 5) holds up or needs tighter QA scoping.
