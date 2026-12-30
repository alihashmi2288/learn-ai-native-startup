# Open-Weight Model Trial — ScopeBrim (`venture/docs/model-trial.md`)

> **Status (`2026-12-31`):** **LIVE 2-MODEL SWITCH DRILL COMPLETED** on Cloudflare Workers AI free tier (`$0.00` billed; raw dated report committed at [2026-12-31-live-model-switch-drill.md](../product/docs/verification/2026-12-31-live-model-switch-drill.md)).

## 1. Models Evaluated Live (Full 20-Case Step 6 Golden Set, Including Held-Out `C-16`–`C-20`)
- **Open-weight Model A (Fast Economy):** Cloudflare Workers AI `@cf/meta/llama-3.1-8b-instruct-fast`
- **Open-weight Model B (Code/Reasoning Candidate):** Cloudflare Workers AI `@cf/qwen/qwen2.5-coder-32b-instruct` *(runs inside Cloudflare with zero extra third-party data processor)*
- *(Earlier synthetic baseline `gemini-3.5-flash-lite` free-tier key was revoked on `2026-12-30` per `security-review.md` `F-04`; Gemini Paid Services comparison awaits paid pilot budget.)*

## 2. Decision Formula (Cost per Successful Job — Never Token Price Alone)
```text
Effective Cost / Job = Model Cost / Job + (Failure Rate × Human QA Rework Cost per Miss)
```

## 3. Live Trial Results (`2026-12-31`, `20` Golden Cases, `$2.00` Rework / Miss)
| Model | Tasks Right (`C-01`–`C-20`) | Held-Out (`C-16`–`C-20`) | Paid Overage Model Cost / Job | Effective Cost / Job | Avg Latency |
| --- | :---: | :---: | :---: | :---: | :---: |
| `@cf/meta/llama-3.1-8b-instruct-fast` | **`19 / 20` (`95%`)** | **`4 / 5`** *(missed `C-18` ERP)* | `~$0.000014` (`$0` free tier) | **`$0.100014`** | `485 ms` |
| **`@cf/qwen/qwen2.5-coder-32b-instruct`** | **`20 / 20` (`100%`)** | **`5 / 5` (`100%`)** | `~$0.000128` (`$0` free tier) | **`$0.000128`** | `777 ms` |

## 4. Evidence-Backed Decision (`Who decided: Me`)
- **Adopt `@cf/qwen/qwen2.5-coder-32b-instruct` inside Cloudflare Workers AI as our active open-weight candidate for `risk_triage`.**
- **Why:** Even though `llama-3.1-8b` uses `9.5×` fewer neurons and runs `38%` faster, missing `C-18` (12,000-product WooCommerce + undocumented ERP migration) pushes its effective cost per successful job to `$0.100` vs. `$0.00013` for `qwen2.5-coder-32b` (`20/20`, `5/5` held-out). Running inside Cloudflare also avoids adding a third-party model subprocessor for routine triage.
