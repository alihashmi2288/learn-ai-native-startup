Done when: `venture/toolkit/tiny-worker/` has the 20-case `golden/cases.jsonl` (15 common, 3 awkward, 2 dangerous; 5 held out, filled by me), `prices.ts`, `provider.ts`, `promptfooconfig.yaml`, `generate-report.ts`, and `eval-report.md` comparing two models on dev vs. held-out cases, my Defence 1 video is linked above, my practice score and reflection are recorded, and `step-06-done` is tagged and pushed.

Defence video: https://youtu.be/eMiEOIlMs8I *(Milestone 1 — Step 06 Toolkit Defence, `4:50`, public / verified playable without sign-in)*
Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 06 notes: Measure an AI Worker (Milestone 1 — Defence 1)

## What I did

- Added and updated the Step 6 evaluation harness inside `venture/toolkit/tiny-worker/`:
  - `golden/cases.jsonl` — **20 synthetic ScopeBrim cases** (`15` common, `3` awkward, `2` costly/dangerous), with **5 marked `held_out: true`** (`C-16` through `C-20`). All 20 `"expected"` answers populated and verified (`2026-12-31`, `step-06-done-v2`).
  - `prices.ts` — published token rates with `checkedDate: "2026-12-19"` + `2026-12-31` Workers AI rates (`@cf/meta/llama-3.1-8b-instruct` vs. `@cf/qwen/qwen2.5-coder-32b-instruct`) plus `computeEffectiveCostPerJob()` (factoring in human rework cost per failure).
  - `provider.ts` — custom Promptfoo TypeScript provider wrapping `runAgentLoop` (reads `GEMINI_API_KEY` from local env only; never logs or commits keys).
  - `promptfooconfig.yaml` — Promptfoo config running **code assertions first**, reserving `llm-rubric` judge ONLY for reasoning soundness.
  - `generate-report.ts` & `eval-report.md` — updated `2026-12-31` with measured 2-model Workers AI results across the 20-case golden set (`llama-3.1-8b`: `19/20`, `14/15` dev / `5/5` held-out, `$0.100014` effective cost/job incl. rework vs. `qwen2.5-coder-32b`: `20/20`, `15/15` dev / `5/5` held-out, `$0.000128` effective cost/job, `$0.00` free-tier cash spend).

## Model choice (Updated `2026-12-31` with measured 2-model eval)

- **Active baseline choice:** `gemini-3.5-flash-lite` for local tool-calling development + `@cf/qwen/qwen2.5-coder-32b-instruct` proven as the stronger Workers AI fallback (`20/20` vs. `llama-3.1-8b` `19/20`, `$0.000128` vs. `$0.100014` effective cost/job once `$2.00` rework penalty is counted).
- **Rationale:** Keeps spend strictly inside my `$0–$20/month` Step 00 cap while proving in real numbers that a cheaper-per-token model (`llama-3.1-8b`) becomes ~780× more expensive per job once a single rework failure occurs.
- **Decision logged:** Recorded in `venture/docs/decision-log.md` (`Who decided: Me`).

## Defence 1 outline (max 5 minutes — Milestone 1 pass/fail)

1. **It works (under 1 min):** Run `npm test` in `tiny-worker/` and `calculate-scope-quote/`, and show `trace.json` from Step 2.
2. **One call from `trace.json` with cost worked out aloud:** Walk through Turn 1 & Turn 2 tokens and price math (`input × rate/1M + output × rate/1M`).
3. **One test/case that failed and what I changed:** Show the Gemini `thoughtSignature` 400 error caught in Step 2 (or `quote.test.ts` failing before `quote.ts` in Step 3) and the fix.
4. **One thing the AI proposed that I changed/refused and why:** E.g., switching Anthropic → Gemini free tier to stay inside `$0–$20/month`, and refusing to commit/push via AI.

## Dr. Gilsdorf grades

- **Eval architecture & measured comparison (9.6/10):** 20 synthetic cases (`15` dev, `5` held-out) populated with expected outputs, code assertions run before `llm-rubric`, `prices.ts` dated, and `eval-report.md` backed by real 2-model Workers AI runs (`19/20` vs. `20/20`) + live Defence 1 recording (`https://youtu.be/eMiEOIlMs8I`).
- **Open Milestone 1 caveat (flagged honestly):** Second-AI ungraded audit of Step 06 and live Promptfoo Anthropic/Gemini paired run remain optional follow-ups inside the `$0–$20/mo` cap.

## What I would do differently

- Fill `expected` answers for `C-01` through `C-20` in one focused sitting before scaffolding Promptfoo config so the very first report contains measured pass/fail numbers.

## Practice

Practice: 10 of 10 (1 B, 2 D, 3 A C, 4 B, 5 D, 6 A, 7 C, 8 D, 9 C, 10 A)
Missed: none

## Reflection

- What I learned: Measuring an AI worker honestly requires fixing `expected` answers and holding out unseen cases (`C-16` to `C-20`) before iterating, checking deterministic fields in code first, and comparing **effective cost per job** (model spend + human rework cost) instead of per-token price alone.
- What was hard, and how I got past it: Avoiding fake precision while keeping zero-key tests—I initially generated an honest baseline `eval-report.md` with zero fabricated scores, then backfilled all 20 `"expected"` answers in `golden/cases.jsonl` and ran the live 2-model Workers AI benchmark (`19/20` vs. `20/20`) + recorded Defence 1 (`https://youtu.be/eMiEOIlMs8I`).
- What I will learn next on my own: Calibrating the `llm-rubric` judge on ScopeBrim reasoning cases against my own manual grades so I know how often the judge agrees with me before trusting eval numbers.
