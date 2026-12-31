# Moat Scorecard, Feature Test & Pivot Triggers — ScopeBrim (`venture/docs/moat.md`)

> **Honest self-score (`2026-12-30`):** Pre-revenue (`0` live customers). Scores reflect **measured evidence today**, not future potential.

## Five-Moat Scorecard (`0` = none, `3` = strong with live evidence)

| Moat | Score (0–3) | Evidence Today | Weak Point / Action |
| --- | --- | --- | --- |
| **1. Niche** | **1 / 3** | 20 synthetic edge cases (`test/edge-cases/scoping-edge-cases.test.ts`) + **`7` real agency-owner scope-creep cases (`EX-01`–`EX-07`, `2026-12-31`)** + `23` draft `KSoR` rules (`rule-01`–`rule-23`) + exact minor-unit math | Need `13` more real estimator cases (`7/20` real) + formal `review-contract.md` sign-off |
| **2. Data** | **0 / 3** | `experience`/`memory` built & isolated (`Step 43`), **`0` live pilot corrections yet** | **Weakest moat** — collect first 10 real agency pilots & permissioned corrections |
| **3. Workflow** | **1 / 3** | `proposal.ready_for_signoff` webhook + external DSoR adapter + per-company skills | Need real agencies wiring webhooks into daily ops |
| **4. Distribution** | **1 / 3** | Direct URL install + plugin + 2 directory packages + 1 outbound channel plan | Run Experiment 01 live (`0` sends yet) |
| **5. Choice of Model** | **2 / 3** *(live 2-model Workers AI switch drill passed `2026-12-31`)* | Model-independent Open Stack, `routeModel()`, deterministic typed tools (`EC-01..20`), **plus live 20-case golden-set switch drill** (`@cf/meta/llama-3.1-8b-instruct-fast` `19/20` missed `C-18` vs. `@cf/qwen/qwen2.5-coder-32b-instruct` **`20/20`**, `5/5` held-out, `$0.00` free tier — [2026-12-31-live-model-switch-drill.md](../product/docs/verification/2026-12-31-live-model-switch-drill.md)) | Need live real-agency edge cases (`EC-21+`) benchmarked against a frontier paid model once revenue starts |

- **Exact rule on customer records (Q6):** Customer records **never** become shared knowledge — only approved, de-identified drafts do.
- **Weakest moat:** **Data (`0 / 3`)** — one concrete action: run first 2 real agency pilots to gather real human corrections (reviewer accept/reject signals wired to Step 43 `experience` records, Q12) with permission. **Re-score date:** **`2027-02-01`**.

## The Feature Test
*"If OpenAI, Anthropic, or Google shipped a 'draft proposal' button next month, what would customers still need ScopeBrim for?"*
- Exact integer minor-unit math & tax/discount/milestone invariants, **tenant-isolated company policy search with cite-or-abstain**, **governed human-only signed approval links + append-only audit trail**, and **external DSoR adapters syncing live with their existing tools**.

## Copycat Question (One-Page Honest Answer)
If a well-funded rival copied ScopeBrim's code **today**, **our users wouldn't stay yet because we have `0` paying users and `0` live compounding data**. What defends ScopeBrim *once live* is not features — it is the growing library of real agency-verified edge cases, single-company tuned memory, signed workflow integrations, and direct customer ownership.

## PPP Pivot Triggers (`Who decided: Me`)
| Trigger | Threshold | Today | Status |
| --- | --- | --- | --- |
| Direct vs. marketplace CAC | Direct CAC `<= 1.5×` marketplace CAC for 2 quarters | `n = 0` | Pending |
| Single-platform revenue concentration | `> 60%` of revenue from 1 directory/vendor | `n = 0` | Pending |
| Incumbent terms / fee pressure | Platform fee jump `> 10%` or API restriction | None | Watch |
| Adapter maintenance cost | `> 10 hrs/mo` keeping 1 vendor adapter alive | `0 hrs` (sandbox) | Watch |

- **Decision today:** Stay **native-first + MCP piggyback** (do **not** pivot off Direct URL Install).
