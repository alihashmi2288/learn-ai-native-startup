# Cost Report: 50 Synthetic ScopeBrim Jobs vs. Step 13 Model

> **Honest simulation label:** These 50 jobs ran **locally & offline** (`npx vitest` / deterministic simulator) using our **measured Step 2 `trace.json` token profile** (`548` input tokens + `~400` output tokens baseline, scaled by job complexity) and **Gemini API free tier (`$0.00` billed)**. Zero paid cloud tokens were consumed and zero live customer data was used.

## 1. Summary Table (50 Made-Up Jobs)

| Job Kind | Count | Avg Input Tok | Avg Output Tok | Est. Paid Model Cost / Job *(at `$3/M` in, `$15/M` out guard rate)* | Billed Cost / Job *(Gemini free tier)* | Avg Human QA (Assumed) | Total Cost / Job *(incl. `$24/hr` QA)* |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Simple landing page scope | 20 | 550 | 380 | `$0.00735` | `$0.00` | 3 min (`$1.20`) | `$1.20735` |
| Standard storefront / MVP | 20 | 900 | 620 | `$0.01200` | `$0.00` | 5 min (`$2.00`) | `$2.01200` |
| Complex API / migration scope | 10 | 1,600 | 980 | `$0.01950` | `$0.00` | 9 min (`$3.60`) | `$3.61950` |
| **50-Job Weighted Total / Avg** | **50** | **900** | **596** | **`$0.01164`/job (`$0.582` total)** | **`$0.00` billed** | **5.0 min (`$2.00`/job)** | **`$2.01164`/job (`$100.58` total)** |

*(Runtime compute on Cloudflare Workers/DO SQLite free tier: `$0.00` billed; hibernation costs `$0.00` while awaiting approval.)*

## 2. Comparison With Step 13 (`venture/toolkit/cost-model/`)

| Line Item | Step 13 Estimate (1 Job) | Step 18 50-Job Average | Difference & Explanation |
| --- | --- | --- | --- |
| **Model spend** *(guard rate)* | `$0.00764` *(based on 1 brief)* | `$0.01164` | **`+$0.00400/job` (`+52.4%`)** — **model token line** moved because 10 complex API/migration briefs carry ~3× more input/output tokens than Step 2's single storefront brief. |
| **Model spend** *(actual billed)* | `$0.00` *(free tier)* | `$0.00` *(free tier)* | Identical (`GEMINI_API_KEY` free tier, inside `$0–$20/mo` cap). |
| **Runtime / hibernation** | `$0.00` | `$0.00` | Hibernated DO (`activeLoops === 0`) incurs zero polling cost during multi-day approvals. |
| **Human QA review** | `$2.00` *(5 min @ `$24/hr`, guessed)* | `$2.00` *(5 min weighted avg, still guessed)* | **Still 99%+ of real total cost** — must be replaced with **timed real pilot QA runs** once Step 12/14 sessions begin. |
| **Total / Job** *(at `$4.00` draft price)* | `$2.00764` (`+$1.992` Contrib. I) | `$2.01164` (`+$1.988` Contrib. I) | `-$0.004/job` shift from complex brief mix; model tokens remain negligible compared to human review minutes. |

## 3. What to Measure Live Next & Cost-Model Revisit Trigger
- Replace assumed QA minutes (`3 / 5 / 9 min`) with stopwatch measurements from real freelancer/agency prototype sessions (Step 14/26).
- Measure real `gemini-3.5-flash-lite` pass & rework rates against the filled Step 6 golden set (`golden/cases.jsonl`).
- **Revisit trigger for `venture/toolkit/cost-model/model.ts`:** Update the Step 13 model's token/QA defaults as soon as live Gemini calls or timed QA sessions show a ≥20% drift from `$0.00764` model cost or `5.0 min` human QA average.
