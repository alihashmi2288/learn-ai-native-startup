# ScopePilot Eval Report (Step 6)

## Golden Set Summary
- Total cases: **20** (15 dev · **5 held-out**)
- Buckets: **15** common · **3** awkward · **2** dangerous
- Expected answers filled by founder/expert: **0 / 20**

## Pricing Reference (checked 2026-12-19)

| Model | Tier | Input / 1M | Output / 1M | Effective Cost Formula (at $2.00 rework/error) |
| --- | --- | --- | --- | --- |
| Claude Sonnet 4.5 (Standard reference) | frontier_or_standard | $3.00 | $15.00 | $0.0135 model + rework = **$0.1135** @ 95% accuracy |
| Gemini 3.5 Flash-Lite (Economy / Free Tier) | economy | $0.10 | $0.40 | $0.0004 model + rework = **$0.1004** @ 95% accuracy |

## Eval Run Results

> **Pending live Promptfoo run:** Fill every `expected` field in `golden/cases.jsonl` yourself first, then run:
> ```powershell
> npx promptfoo eval --output eval-results.json
> node --experimental-strip-types generate-report.ts
> ```
> No scores are fabricated before the run finishes.
