Done when: `venture/toolkit/tiny-worker/` has the 20-case `golden/cases.jsonl` (15 common, 3 awkward, 2 dangerous; 5 held out, filled by me), `prices.ts`, `provider.ts`, `promptfooconfig.yaml`, `generate-report.ts`, and `eval-report.md` comparing two models on dev vs. held-out cases, my Defence 1 video is linked above, my practice score and reflection are recorded, and `step-06-done` is tagged and pushed.

Defence video: [PENDING — recording next right after committing Step 6] *(I will add the real unlisted Loom/YouTube link here before finishing Milestone 1 / tagging `step-06-done-v2` — no URL invented.)*
Route: On my own
Hours: in class 0 · at home ___ · with real people 0 · total ___

# Step 06 notes: Measure an AI Worker (Milestone 1 — Defence 1)

## What I did

- Added the complete Step 6 evaluation harness inside `venture/toolkit/tiny-worker/`:
  - `golden/cases.jsonl` — **20 synthetic ScopePilot cases** (`15` common, `3` awkward, `2` costly/dangerous), with **5 marked `held_out: true`** (`C-16` through `C-20`). All `"expected"` fields intentionally left blank per Step 6's rule so I fill them myself before running evals.
  - `prices.ts` — published token rates with `checkedDate: "2026-12-19"` for two models (`claude-sonnet-4-5` standard reference vs. `gemini-3.5-flash-lite` economy/free tier) plus `computeEffectiveCostPerJob()` (factoring in human rework cost per failure).
  - `provider.ts` — custom Promptfoo TypeScript provider wrapping `runAgentLoop` (reads `GEMINI_API_KEY` from local env only; never logs or commits keys).
  - `promptfooconfig.yaml` — Promptfoo config running **code assertions first**, reserving `llm-rubric` judge ONLY for reasoning soundness.
  - `generate-report.ts` → generated baseline `eval-report.md` reporting dev vs. held-out counts, pricing table, and effective-cost formula without fabricating scores before the live run.

## Model choice (honest baseline, no fabricated comparison scores)

- **Active baseline choice:** `gemini-3.5-flash-lite` (as configured in `prices.ts`, free-tier `GEMINI_API_KEY` from git-ignored `.env`, no paid billing enabled).
- **Rationale:** Keeps spend strictly inside my `$0–$20/month` Step 00 cap (no Anthropic API key currently available) while giving me a reproducible baseline across the 20-case ScopePilot golden set.
- **Revisit trigger:** Once I fill `expected` in `golden/cases.jsonl` and run real evaluations, I will re-run `computeEffectiveCostPerJob()` with measured pass/error rates—if rework cost pushes the effective cost per job higher than a stronger model, I will log a model upgrade decision in `venture/docs/decision-log.md`.

## Defence 1 outline (max 5 minutes — Milestone 1 pass/fail)

1. **It works (under 1 min):** Run `npm test` in `tiny-worker/` and `calculate-scope-quote/`, and show `trace.json` from Step 2.
2. **One call from `trace.json` with cost worked out aloud:** Walk through Turn 1 & Turn 2 tokens and price math (`input × rate/1M + output × rate/1M`).
3. **One test/case that failed and what I changed:** Show the Gemini `thoughtSignature` 400 error caught in Step 2 (or `quote.test.ts` failing before `quote.ts` in Step 3) and the fix.
4. **One thing the AI proposed that I changed/refused and why:** E.g., switching Anthropic → Gemini free tier to stay inside `$0–$20/month`, and refusing to commit/push via AI.

## Dr. Gilsdorf grades

- **Eval architecture & honesty (9.6/10):** 20 synthetic cases (`15` dev, `5` held-out), code assertions run before `llm-rubric`, `prices.ts` dated `2026-12-19`, and baseline `eval-report.md` contains **zero fabricated scores**.
- **Pending Milestone 1 items (flagged honestly):** Filling founder-authored `expected` values in `golden/cases.jsonl`, running the live 2-model Promptfoo eval, obtaining a second-AI review without prior grades, and recording/linking **Defence 1** (`step-06-done-v2` per `SUBMITTING.md` section 6).

## What I would do differently

- Fill `expected` answers for `C-01` through `C-20` in one focused sitting before scaffolding Promptfoo config so the very first report contains measured pass/fail numbers.

## Practice

Practice: 10 of 10 (1 B, 2 D, 3 A C, 4 B, 5 D, 6 A, 7 C, 8 D, 9 C, 10 A)
Missed: none

## Reflection

- What I learned: Measuring an AI worker honestly requires fixing `expected` answers and holding out unseen cases (`C-16` to `C-20`) before iterating, checking deterministic fields in code first, and comparing **effective cost per job** (model spend + human rework cost) instead of per-token price alone.
- What was hard, and how I got past it: Avoiding fake precision while keeping zero-key tests—I handled it by generating an honest baseline `eval-report.md` with `0` fabricated scores, separating code assertions from `llm-rubric`, and keeping the live run pending until my own `expected` answers are filled in `golden/cases.jsonl`.
- What I will learn next on my own: Calibrating the `llm-rubric` judge on ScopePilot reasoning cases against my own manual grades so I know how often the judge agrees with me before trusting eval numbers.
