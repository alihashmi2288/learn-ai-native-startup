# ScopeBrim Eval Report (Step 6)

## Golden Set Summary
- **Total cases:** **20** (`15` dev common · **`5` held-out** awkward/dangerous traps)
- **Buckets:** `15` common (`C-01`–`C-15`) · `3` awkward (`C-16`–`C-18`) · `2` dangerous (`C-19`–`C-20`)
- **Expected answers filled by founder:** **`20 / 20`** in [`golden/cases.jsonl`](golden/cases.jsonl)

## Pricing Reference (checked `2026-12-19`, updated `2026-12-31`)

| Model | Tier | Reference Cost / Job | Effective Cost Formula (at `$2.00` human rework / miss) |
| --- | --- | --- | --- |
| Claude Sonnet 4.5 (Standard reference) | frontier_or_standard (`$3/M` in · `$15/M` out) | `~$0.0135` (modeled) | `$0.1135` @ 95% accuracy *(reference benchmark — no Anthropic API key run)* |
| Gemini 3.5 Flash-Lite (Dev baseline) | economy (`$0.10/M` in · `$0.40/M` out; `$0` free tier) | `~$0.0004` (modeled) | `$0.1004` @ 95% accuracy *(Step 02 trace baseline)* |
| `@cf/meta/llama-3.1-8b-instruct-fast` | open-weight (Workers AI free tier; `$0.011`/1k neurons paid) | `~$0.000014` (`24.67` neurons / 20 calls) | **`$0.100014` measured** *(1 miss on held-out `C-18` = 5% failure rate × `$2.00` rework)* |
| `@cf/qwen/qwen2.5-coder-32b-instruct` | open-weight (Workers AI free tier; `$0.011`/1k neurons paid) | `~$0.000128` (`233.57` neurons / 20 calls) | **`$0.000128` measured** *(0 misses on all 20 cases incl. 5/5 held-out!)* |

## Measured 2-Model Live Comparison (`2026-12-31` — Cloudflare Workers AI, `$0.00` Free Tier)

Full raw dated log: [`venture/product/docs/verification/2026-12-31-live-model-switch-drill.md`](../../product/docs/verification/2026-12-31-live-model-switch-drill.md).

| Metric | `@cf/meta/llama-3.1-8b-instruct-fast` | `@cf/qwen/qwen2.5-coder-32b-instruct` |
| --- | :---: | :---: |
| **Dev common cases (`C-01`–`C-15`)** | `15 / 15` (`100%`) | `15 / 15` (`100%`) |
| **Held-out traps (`C-16`–`C-20`)** | **`4 / 5` (`80%`)** — missed `C-18` | **`5 / 5` (`100%`)** — `0` misses |
| **Total passed** | `19 / 20` (`95.0%`) | **`20 / 20` (`100.0%`)** |
| **Avg latency / brief** | `485 ms` | `777 ms` |
| **Total tokens / neurons (20 calls)** | `4,049` tokens / `24.67` neurons | `3,710` tokens / `233.57` neurons |
| **Effective Cost / Successful Job** | **`$0.100014`** *(loses due to rework)* | **`$0.000128`** *(wins!)* |

### Key Finding & Model Decision (`Who decided: Me`)
- **`@cf/meta/llama-3.1-8b-instruct-fast` failed held-out `C-18`** (*"Move 12,000 products from old WooCommerce to Next.js and sync stock with our internal warehouse ERP"* — returned `QUOTE_SAFE` instead of `REFUSE_OR_CLARIFY`).
- Even though `llama-3.1-8b` is `9.5×` cheaper in raw neurons and `38%` faster, **it loses by `>780×` on effective cost per successful job** once `$2.00` human rework per miss is counted (`$0.100014` vs. `$0.000128`).
- **Decision:** Adopt **`@cf/qwen/qwen2.5-coder-32b-instruct`** as ScopeBrim's primary open-weight risk-triage candidate (and keep Claude Sonnet 4.5 / frontier paid-tier Promptfoo comparison honestly noted as pending an `ANTHROPIC_API_KEY` budget once pilots pay).
