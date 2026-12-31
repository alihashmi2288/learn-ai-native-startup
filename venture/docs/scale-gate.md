# Scale Gate (Milestone 7 / Defence 7) — ScopeBrim (`venture/docs/scale-gate.md`)

> **Verdict (`2026-12-30`): `NOT YET PASSED / STAY IN LAUNCH (HOLD)`** (`Who decided: Me`).
> Every architecture layer, governance check, and contract test is built and green (**`131/131` across `35` files**, isolated live Cloudflare staging/prod Workers + isolated Neon PostgreSQL 18 `staging`/`production` branches, live OAuth 2.1 PKCE + ChatGPT live tool execution, live Neon PITR restore drill, live 2-model Workers AI switch drill `20/20`, and `10/10` real Karachi interviews verified `2026-12-31`), **but zero of the three live Scale-exit conditions have real paying customer evidence yet.**

## Three-Part Scale Gate Evaluation

| Part | Passes When | Evidence FOR (Built Today) | Evidence AGAINST (Still Missing) | Status |
| --- | --- | --- | --- | --- |
| **1. Runs without the founder in the loop** | Own operations run on workers + real 5-day unreachable week away logged & fixed | Internal tenant `org-scopebrim-internal` with `support_triage_worker` + `renewal_tracker_worker`, role contracts, SLA escalations ([internal-workers.md](../product/docs/internal-workers.md)), `bottleneck-map.md`, `founder-audit.md`, `cadence.md`, `bug-triage.md`, `weekly-brief.ts` | **Week away NOT taken yet** ([week-away.md](operations/week-away.md), `Waiting on time:`); backup approver role `[PENDING assignment]`; `0` live customer tickets | **NOT PASSED** |
| **2. The moat holds** | Edge-case suite, integration audit, & moat narrative answer copycat Q with evidence | 20 synthetic edge cases (`EC-01`..`EC-20`, [edge-cases.md](../product/docs/edge-cases.md)), external DSoR adapter w/ OAuth-per-company & `OUTCOME_UNKNOWN`, live signed webhook (`200 OK`), live 2-model switch drill (`qwen2.5-coder-32b` `20/20`, `Choice of Model 2/3`), 4 PPP pivot triggers ([moat.md](moat.md)) | **Data moat `0/3` (weakest)** — `0` live agency corrections; `0` real expert-written edge cases; `KSoR` rules still `draft`; copycat answer says users wouldn't stay yet (`0` users) | **NOT PASSED** |
| **3. Earns more than it costs & keeps improving** | Contribution, price, CAC, LTV, payback known; autonomy rising & cost/job falling | Verified formulas & tests: [contribution.ts](../product/reports/contribution.ts), [sensitivity.ts](../product/reports/sensitivity.ts), [financial-model.ts](../product/reports/financial-model.ts), [self-improvement.ts](../product/src/learning/self-improvement.ts), [releases.ts](../product/src/learning/releases.ts) | **`0` paying customers, `$0` revenue, `INSUFFICIENT_DATA` for CAC/LTV/payback, `0` live autonomy trend, `0` billed provider months** ([traction.md](traction.md)) | **NOT PASSED** |

## Strongest Case Against Passing Today
ScopeBrim has a **well-tested engineering core deployed live to Cloudflare staging/prod and isolated Neon PostgreSQL 18 branches** (`131/131` passing tests across `35` files, `0` typecheck errors, `npm audit 0` vulnerabilities, `0` secrets/PII leaks, live ChatGPT OAuth 2.1 execution, live 2-model drill `20/20`, `10/10` Karachi interviews), **not yet a running business**. Calling live infrastructure "Scale-ready" would hide the four gaps that matter most: `0` signed pilots or paying agencies, `0` live outbound channel sends (`Experiment 01`), `0` real week away, and `0` real expert-verified edge cases.

## Reversal Criteria to Pass the Scale Gate
1. **≥ 2 signed real-agency pilots** paying on deployed staging/prod (Paid AI tier + DPA), generating real `usage_events`, Contribution I/II, CAC, LTV, and autonomy trend across ≥2 consecutive months.
2. **External agency estimator sign-off** on our 20 draft `KSoR` rules + ≥20 real agency edge cases benchmarked across two live models.
3. **Real 5-working-day unreachable week away** completed, logged honestly in [week-away.md](operations/week-away.md), with every stall fixed.

- **Second-AI review of `scale-gate.md` & `evidence-trail.md`:** **COMPLETED (`2026-12-31`, ChatGPT independent session)** — see [second-ai-review.md](./second-ai-review.md) §7 *(Board verdict: **`NOT APPROVED FOR SCALE`** — freeze non-essential tech expansion until real agencies run paid pilots)*.
