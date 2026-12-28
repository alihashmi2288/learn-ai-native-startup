# Unit Economics — ScopeBrim (`venture/docs/unit-economics.md`)

> **Honest status (`2026-12-28`):** ScopeBrim is **pre-launch** (`0` paying customers, `0` live pilot months). Every live bill line and real-customer ratio below is marked **`[PENDING FIRST PAID PILOT MONTH]`**. The formulas and sensitivity math are verified by code (`venture/product/reports/contribution.ts`, `sensitivity.ts`, `test/reports/contribution.test.ts`).

## 1. Current Pilot Actuals (Honest Pre-Launch)
- Paying customers: **`0`**
- Real monthly billed spend: **`$0.00`** (strict `$0–$20/mo` cap; free-tier `gemini-3.5-flash-lite` + offline CI)
- Embedding cost estimate (from Step 32): Workers AI `bge-m3` **`$0.00/mo`** on `10,000` free neurons/day (~20 docs / 40K tokens once per company)
- Provider bill reconciliation (Cloudflare / Neon / Gemini): **`[PENDING FIRST PAID PILOT MONTH]`** (bills never committed to Git)
- Per-customer monitoring rule (Q7): inspect `byCustomer` individually every month so any **negative Contribution I** account is flagged and acted on immediately — never masked inside blended averages.

## 2. Sensitivity & Biggest Cost Line (`sensitivity.ts`, base price `$4.00`/accepted proposal)

| Scenario | Review Min | Model Cost | Runtime | Direct Cost | Contribution I |
| --- | --- | --- | --- | --- | --- |
| `review=0m (self-serve)` | 0 min | `$0.004` | `$0.016` | **`$0.020`** | **`+$3.980`** |
| `review=2m` | 2 min | `$0.004` | `$0.016` | `$0.820` | `+$3.180` |
| `review=5m (base QA)` | 5 min | `$0.004` | `$0.016` | `$2.020` | `+$1.980` |
| `review=10m (heavy QA)` | 10 min | `$0.004` | `$0.016` | `$4.020` | **`−$0.020`** |
| `model=frontier ($0.04)` | 5 min | `$0.040` | `$0.016` | `$2.056` | `+$1.944` |
| `context=4x` | 5 min | `$0.016` | `$0.016` | `$2.032` | `+$1.968` |

- **Biggest line:** **Human review time** (at `5 min × $24/hr = $2.00`, review is **`99%`** of direct cost).
- **What shrinks it:** Tighter `scope-risk-triage` citations + deterministic checks + self-serve customer review instead of done-for-you human QA. Switching to a cheaper model barely moves margin compared to cutting 2–3 review minutes.

## 3. Margin-Based Price Floors (`directCost / (1 - targetMargin)`)

| Delivery Mode | Direct Cost / Job | **50% Margin Floor** | **70% Margin Floor** |
| --- | --- | --- | --- |
| **Self-serve (`0m` vendor QA)** | `$0.02` | **`$0.04`** | **`$0.07`** |
| **Done-for-you QA (`5m @ $24/hr`)** | `$2.02` | **`$4.04`** | **`$6.73`** |

> **Implication:** At `$4.00/job`, done-for-you QA misses even the 50% floor (`$4.04`) — so `$4.00/job` (`$20/mo` for 5 proposals) is **self-serve only**. Done-for-you QA requires `$15–$25+` per proposal.

## 4. CAC, LTV & Payback (Formulas Verified — `0` Real Customers)
- `CAC = outreachSpendUsd / customersWon` ⇒ **`[PENDING — 0 customers won]`**
- `LTV = monthlyContributionPerCustomerUsd × expectedMonthsRetained` (uses **contribution**, never revenue!) ⇒ **`[PENDING]`**
- `Payback = CAC / monthlyContributionPerCustomerUsd` ⇒ **`[PENDING]`**
- Sample-size disclosure: **`INSUFFICIENT_DATA (n=0 real paying customers)`** — never project fake payback ratios before real cohorts exist.
