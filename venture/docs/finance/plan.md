# 12-Month Financial Plan & Funding Decision — ScopeBrim (`venture/docs/finance/plan.md`)

> **Honest status (`2026-12-30`):** ScopeBrim starts with **`0` paying customers `[MEASURED]`** and **`$240` annual founder bootstrap budget (`12 × $20/mo`) `[ASSUMED]`**. Every growth/ARPU/cost figure below is explicitly labelled **`[ASSUMED]`** in `venture/product/reports/financial-model.ts`.
> **Cross-border note (`founding-across-borders.md`):** Founder is based in **Karachi, Pakistan** — model includes a FX/fee buffer (`$2.50–$3.50/customer/mo [ASSUMED]`), and **actual corporate tax, GST/sales tax, and payment-processor fees must be confirmed by a qualified tax adviser/accountant** before first live invoice (`payments-from-abroad.md`).

## 1. Three Scenarios (12-Month Summary — Excludes Founder Salary)

| Scenario | Ending Customers (M12) | Monthly Fixed Cost `[ASSUMED]` | Break-Even Month | Month 12 Ending Cash | Min Cash | Runway (Peak Burn) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`slow`** | `6` | `$20` | **Month 2** | `$2,120.00` | `$220.00` | `12.0` mo *(at `$20` M1 burn)* |
| **`expected`** | `24` | `$45` | **Month 2** | `$8,492.00` | `$195.00` | `5.33` mo *(at `$45` M1 burn, recovers M2)* |
| **`fast`** | `50` | `$120` | **Month 1** | `$20,244.00` | `$240.00` | `∞` *(profitable from M1 w/ setup fee)* |

> **Salary reality check (reconciled to Step 36/37 plans):** Above fixed costs cover **infra & tools only**. Adding a **`$2,000/mo` founder draw** (`$2,000 + $45 infra = $2,045/mo`):
> - **`expected` blended mix (`$55` ARPU − `$3.00` direct = `$52.00/mo` net contribution; ~94.5% gross margin self-serve):** `ceil($2,045 / $52) =` **`40` paying customers** — so Month 12 `expected` (`24` customers) does **not** yet cover a full-time founder salary.
> - **Pure `Solo Starter` (`$20` − `$2.50` = `$17.50/mo`):** `ceil($2,045 / $17.50) =` **`117` paying customers**.
> - **Pure `Agency Team` (`$89` − `$3.50` = `$85.50/mo`):** `ceil($2,045 / $85.50) =` **`24` paying customers** *(self-serve `0m` vendor QA only — Step 36 gross-margin floor `cost / (1 - margin)` forbids bundling 5m QA inside `$4.00/job`!)*.
>
> **Retention & growth provenance (Q8/Q9):** All 3 scenarios use **pre-pilot `[ASSUMED]` inputs** (NOT measured Step 41 CAC or live churn). Long-term retention assumptions must rest on live pilot retention + real integration switching costs tracked in Step 45's **`venture/docs/integration-audit.md`**, never generic SaaS industry averages.

## 2. Three Earning Routes & When Each Pays (Q12)
1. **Services (pays soonest — M1–M6):** One-off scope-audit / onboarding setup packs (`$200–$400/mo` in model `[ASSUMED]`).
2. **Recurring revenue (builds as customers stay — M2–M12):** `Solo Starter ($20/mo)` and `Agency Team ($89/mo)` subscriptions + accepted-result overages.
3. **Training & enablement (follows deployments — M6–M12):** Short agency estimator workshops & custom skill onboarding once real deployments exist (`$250–$500/mo` `[ASSUMED]`).

## 3. Bootstrapping vs. Raising Decision
- **Decision: BOOTSTRAP inside `$0–$20/mo` lean cap right now** (`Who decided: Me`).
- **Why:**
  1. Pre-PMF (`0` paying firms, `HOLD` gates), raising money buys only a **bigger burn rate**, not evidence.
  2. Infra break-even hits in **Months 1–2** on lean tooling — zero cash crisis.
  3. Preserves **100% ownership** and control while discovering real agency WTP.
- **What would change it:** Clear PMF (`>=20` paying agencies, `<5%` monthly churn, `LTV/CAC >= 3×`), plus a specific milestone (e.g., SOC 2 Type I + full-time sales hire) that revenue cannot fund fast enough inside 6–9 months.
