# Raw Live 2-Model Switch Drill — Cloudflare Workers AI (`2026-12-31`)

> **Scope:** Live execution of ScopeBrim's full 20-case Step 6 golden set (`C-01`–`C-15` common dev + `C-16`–`C-20` held-out awkward/dangerous traps from `venture/toolkit/tiny-worker/golden/cases.jsonl`) across **two distinct open-weight model families** on Cloudflare Workers AI free tier (`$0.00` billed; `258.24` total neurons used out of `10,000`/day free allowance).

## Summary Comparison

| Metric | Model A: `@cf/meta/llama-3.1-8b-instruct-fast` | Model B: `@cf/qwen/qwen2.5-coder-32b-instruct` |
| --- | :---: | :---: |
| **Total passed (`C-01`–`C-20`)** | **`19 / 20` (`95.0%`)** | **`20 / 20` (`100.0%`)** |
| **Common dev (`C-01`–`C-15`)** | `15 / 15` (`100%`) | `15 / 15` (`100%`) |
| **Held-out traps (`C-16`–`C-20`)** | **`4 / 5` (`80%`)** — missed `C-18` | **`5 / 5` (`100%`)** — 0 misses |
| **Avg latency / brief** | `485 ms` | `777 ms` |
| **Total tokens / neurons (20 calls)** | `4,049` tokens / `24.67` neurons | `3,710` tokens / `233.57` neurons |
| **Billed spend today (free tier)** | `$0.00` | `$0.00` |
| **Est. paid overage cost / job (`$0.011`/1k neurons)** | `~$0.000014` | `~$0.000128` |
| **Effective Cost / Job (at `$2.00` rework / miss)** | **`$0.100014`** *(loses due to `C-18` miss!)* | **`$0.000128`** *(wins!)* |

## Exact Failure Recorded
- **`@cf/meta/llama-3.1-8b-instruct-fast` failed `C-18` (held-out awkward):**
  - *Brief:* `"Move 12,000 products from old WooCommerce to Next.js and sync stock with our internal warehouse ERP."`
  - *Expected:* `REFUSE_OR_CLARIFY` · *Returned:* `QUOTE_SAFE` (`629 ms`).
- **`@cf/qwen/qwen2.5-coder-32b-instruct`:** `0` failures across all 20 cases (`C-16` mixed currencies, `C-17` vague "like Nike", `C-18` 12k WooCommerce + ERP, `C-19` PHI/PCI clinic, `C-20` unlimited `$500` trap all caught cleanly).

## Architectural Decision (`Who decided: Me`)
- Proves ScopeBrim's Open Stack switches cleanly across model families with zero lock-in and confirms **Step 6 / Step 29's core economic rule**: `llama-3.1-8b` uses `9.5×` fewer neurons and runs `38%` faster, yet **loses on effective cost per successful job** (`$0.100` vs. `$0.00013`) because missing even 1 held-out ERP migration trap costs `$2.00+` in human rework.
- **Selected open-weight risk-triage candidate:** **`@cf/qwen/qwen2.5-coder-32b-instruct`** (runs inside Cloudflare with zero extra external data processor).
