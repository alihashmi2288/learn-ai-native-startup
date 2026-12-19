# First Price & Unit Economics — ScopePilot (Draft, Pending `INT-XX` Quotes)

> **Honest evidence note:** Step 12 interviews are currently `0 / 10` real calls completed, so **zero interviewee quotes (`INT-XX`) are invented here**. Competitor prices are sourced from `venture/docs/market.md` (checked `2026-12-19`), and `scope_draft` input tokens come from our real Step 2 `trace.json` (`548` input tokens). Everything else is honestly labelled `guessed`.

---

## 1. First Price per Accepted Result (Draft Hypothesis)

- **Self-serve Solo Starter:** **`$4.00` per accepted proposal** (bundled as **`$20/month` for 5 proposals** — anchored below HoneyBook `$29/mo`, Proposify `$39/mo`, and Qwilr `$35/mo`, and compatible with pay-per-proposal credits if Step 12 shows lumpy volume).
- **Agency Team Tier (Expansion hypothesis from `market.md`):** **`$79–$99/month`** for 2–10 person teams with shared templates, approval gates, and change requests.
- **Evidence status:** `guessed` *(replace with `quoted` from `INT-01`–`INT-10` once Step 12 interviews land)*.

---

## 2. Direct Cost Breakdown & Contribution I (1 Customer, 1 Month = 5 Proposals)

Computed by [`venture/toolkit/cost-model/model.ts`](../toolkit/cost-model/model.ts) (dated `2026-12-19`):

| Line | Per Job | Monthly (5 Jobs) | Evidence Label | Source |
| --- | --- | --- | --- | --- |
| `scope_risk_triage` (Sonnet-class ref) | `$0.0074` | `$0.0368` | `guessed` | Estimate before Step 18 trace |
| `scope_draft` (Sonnet-class ref) | `$0.0069` | `$0.0345` | `measured` (input) / `guessed` (output) | Step 2 `trace.json` (`202 + 346 = 548` in) |
| `calculate_scope_quote` (code) | `$0.0000` | `$0.0000` | `measured` | `venture/toolkit/calculate-scope-quote/quote.ts` |
| `followup_draft` (`gemini-3.5-flash-lite`) | `$0.0002` | `$0.0008` | `guessed` | Economy route estimate |
| **Total Model Calls** | **`$0.0144`** | **`$0.0720`** | mixed | Conservative paid-API stress test |
| Runtime (CF Workers + Neon) | `$0.0050` | `$0.0250` | `guessed` | Serverless estimate |
| **Human review (5 min @ `$24/hr`)** | **`$2.0000`** | **`$10.0000`** | `guessed` | Assumes human QA before send |
| **Total Direct Cost** | **`$2.0194`** | **`$10.0970`** | mixed | Sum of above |
| **Revenue (`$4.00/job` × 5)** | **`$4.0000`** | **`$20.0000`** | `guessed` | Draft solo starter price |
| **Contribution I** | **`$1.9806`** (`49.5%`) | **`$9.9030`** | computed | Revenue minus direct cost |

---

## 3. Sensitivity Table (0.5× and 2×)

| Assumption Changed | 0.5× Cost / Job | 0.5× Contribution I | 2× Cost / Job | 2× Contribution I |
| --- | --- | --- | --- | --- |
| **Human review minutes** (`5 min` base) | `$1.0194` | **`$2.9806`** (`74.5%`) | `$4.0194` | **`-$0.0194`** (**NEGATIVE!**) |
| Model tokens (`$0.0144` base) | `$2.0122` | `$1.9878` (`49.7%`) | `$2.0338` | `$1.9662` (`49.2%`) |
| Runtime (`$0.0050` base) | `$2.0169` | `$1.9831` (`49.6%`) | `$2.0244` | `$1.9756` (`49.4%`) |

---

## 4. The Line That Matters Most

**Human review minutes (`99.0%` of total direct cost at `$2.00 / $2.0194`).**
- Doubling model tokens changes Contribution I by only **`$0.0144`**.
- Doubling review time from 5 min to **10 min** flips Contribution I **negative (`-$0.0194/job`)**!
- **Strategic takeaway:**
  - If **ScopePilot provides human QA** (done-for-you service), `$4.00/proposal` is too low — price must be **`$15–$25+` per reviewed proposal**.
  - If **the buyer reviews their own draft** (self-serve software with automated deterministic checks from `quote.ts` + `review-contract.md`), ScopePilot's direct variable cost per job drops to **`~$0.02/job`** (**`>99%` gross margin** before support!).
- **Next interview question to test it (Step 12):** *"On the last quote you sent, how many minutes did you spend checking numbers and exclusions yourself — and would you pay less to check it yourself or more for someone to verify it?"*
