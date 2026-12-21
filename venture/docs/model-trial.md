# Open-Weight Model Trial — ScopeBrim (`venture/docs/model-trial.md`)

> **Honest status:** **`[PENDING LIVE GOLDEN-SET RUN]`** — zero fabricated accuracy or latency scores. Candidate comparison matrix and decision formula are locked below before spending anything beyond `$0–$20/mo`.

## 1. Models on Trial (Same Step 6 Golden Set, Including Held-Out `C-16`–`C-20`)
- **Current baseline:** `gemini-3.5-flash-lite` (Google AI Studio free tier for synthetic tests; **Paid Services required** for real EEA/CH/UK or `customer-brief` data).
- **Open-weight candidate:** Cloudflare Workers AI (`@cf/qwen/qwen2.5-coder-7b-instruct` or `@cf/meta/llama-3.1-8b-instruct`) — runs inside Cloudflare with no extra data processor.

## 2. Decision Formula (Cost per Successful Job — Never Token Price Alone)
```text
Effective Cost / Job = Model Cost / Job + (Error Rate × Human QA Cost per Wrong Job)
```
*Example from Step 29 Q7:* A cheaper model (`$0.01/job`, `90%` right) with `$1.50` rework costs **`$0.16/job`**, **losing** to a frontier model (`$0.05/job`, `94%` right → **`$0.14/job`**).

## 3. Trial Table (Fill After Live Promptfoo Run)
| Model | Tasks Right (`C-01`–`C-20`) | Rule-Following | Model Cost / Job | Effective Cost / Job | Avg Latency |
| --- | --- | --- | --- | --- | --- |
| `gemini-3.5-flash-lite` | `[PENDING]` | `[PENDING]` | `$0.00` (free tier) | `[PENDING]` | `[PENDING]` |
| Workers AI open-weight | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` | `[PENDING]` |

## 4. Provisional Decision (`Who decided: Me`)
Keep `gemini-3.5-flash-lite` as the **synthetic/dev baseline** until real golden-set `expected` answers are filled and both models run side by side. Adopt open-weight **only** for `risk_triage` / routine activities where it wins on **cost per successful job** and respects every data-class rule.
