# Fleet Pricing & Build vs. Rent — ScopeBrim (`venture/docs/finance/fleet-and-price.md`)

> Following Book Lessons **37.6** (*A fleet and its price*) and **37.7** (*Build or rent, once more*).
> Every line is explicitly labelled **`[MEASURED]`** or **`[ASSUMED]`**.

## 1. ScopeBrim's Worker Fleet (3 Core Workers)

| Worker | Tenant | Primary Job | Direct Cost / Job | Status |
| --- | --- | --- | --- | --- |
| **`proposal_worker`** | Customer org (`company_id`) | Brief → deterministic quote + exclusions + draft proposal package | `$0.02` self-serve (`$0.004` model + `$0.016` runtime) `[ASSUMED]` | Offline tested (`120/120` suite) |
| **`support_triage_worker`** | `org-scopebrim-internal` | Approved-doc Q&A + severity routing + SLA escalations | `~$0.00` (keyword/approved-doc lookup) `[MEASURED offline]` | Built in Step 46 |
| **`renewal_tracker_worker`** | `org-scopebrim-internal` | 30-day renewal tracking + reminder drafts + exception escalation | `~$0.00` (metadata-only logic) `[MEASURED offline]` | Built in Step 46 |

## 2. Fleet Price Worked Out (37.6)
- **Self-serve `Solo Starter`:** `$20/mo` incl. `5` accepted proposals (`$4.00`/job; `+$3.98` modeled C1/job at `$0.02` direct cost `[ASSUMED]`).
- **Self-serve `Agency Team`:** `$89/mo` incl. `30` accepted proposals (`$2.97`/job included, `$3.50` overage; `+$2.95` to `+$3.48` modeled C1/job `[ASSUMED]`).
- **Done-for-you QA warning:** Adding `5 min` of vendor QA (`$2.00 @ $24/hr [ASSUMED]`) lifts direct cost to `$2.02`/job (`$4.04` at 50% margin floor) — therefore **done-for-you QA is NOT included in `$20`/`$89` self-serve plans**.
- **Marketplace fee sensitivity & pivot math (Step 49 Q6 / Step 45 PPP triggers):** `financial-model.ts` includes `marketplaceFeeSharePct` so fees come directly out of contribution. **Pivot threshold rule:** compare `marketplaceFeeSharePct × monthlyRevenue` against the monthly cost of running Direct URL Install (`venture/docs/growth-and-platform-risk.md`). Example `[ASSUMED]`: at `$5,000/mo` revenue and `$1,000/mo` direct-channel cost, any marketplace fee above **`20%`** (`$1,000 / $5,000`) makes shifting buyers to Direct URL Install cheaper.

## 3. Build vs. Rent With Our Numbers (37.7 — Including Running Costs!)

| Option | Fixed Monthly Cost (incl. ops hours!) | Variable / Job | Total @ `20` jobs/mo (pilot) | Total @ `2,500` jobs/mo (scale) |
| --- | --- | --- | --- | --- |
| **Own Platform (Cloudflare + Neon + Open Stack)** | `$400` *(`16 hrs/mo × $24/hr` founder ops = `$384` + `$16` base infra)* `[ASSUMED]` | `$0.02` `[ASSUMED]` | `$400.40` | **`$450.00`** |
| **Hosted Managed Platform (Rented)** | `$25` *(base hosted seat/tier)* `[ASSUMED]` | `$0.25` *(hosted per-job fee)* `[ASSUMED]` | **`$30.00`** | `$650.00` |
| **Crossover Point (`compareBuildVsRent()`)** | `($400 - $25) / ($0.25 - $0.02) = 375 / 0.23 = 1,630.43` | — | — | **`1,631` jobs/mo** |

> **Honest note:** At **cash-only** free-tier spend (`$0–$20/mo`), running our own Open Stack costs less cash right away. When **founder ops time** is honestly priced (`$400/mo [ASSUMED]`), a hosted platform wins at low volume (`<1,631 jobs/mo`). We keep the Open Stack today only because **zero billed cash + model portability + `FORCE ROW LEVEL SECURITY` control** matter more inside our `$0–$20/mo` cap — revisit if ops time passes `10 hrs/mo` (Step 16 reversal trigger!).
