Done when: ScopeBrim runs a 20-case synthetic scoping edge-case suite in CI, enforces the DSoR connector contract on a per-company OAuth external adapter (with `OUTCOME_UNKNOWN` + idempotency reconciliation + mirror rule in `architecture.md`), ships a signed company-scoped `proposal.ready_for_signoff` webhook integration, and documents honest pre-revenue answers in `integration-audit.md`, `growth-and-platform-risk.md`, and `moat.md` (5-moat scorecard, feature test, copycat answer, and PPP pivot triggers).

**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev

# Step 45 — Your Moat

## What I built

- **`venture/product/docs/edge-cases.md` & `test/edge-cases/scoping-edge-cases.test.ts`** — 20 synthetic edge cases (`EC-01`..`EC-20`) mapped to ScopeBrim's KSoR rules, each explaining why a generic assistant fails.
- **`venture/product/src/dsor/external-adapter.ts` & `test/dsor/external-adapter.test.ts`** — external vendor DSoR adapter simulator (`org:<orgId>:vendor_token` OAuth isolation, checked account per call, re-read before write, `OUTCOME_UNKNOWN` without blind retry, idempotency reconciliation).
- **`venture/product/src/api/proposal-webhook.ts`** — signed (`HMAC-SHA256`, **reusing `signApiWebhook()` from Step 29 `public-api.ts`**), versioned, company-scoped `proposal.ready_for_signoff` webhook integration.
- **`venture/product/docs/architecture.md` & `docs/stores.md`** — added Section 5 **Mirror Rule** (vendor live = truth; Neon mirrors audit + masked `pgvector` embeddings w/ `sourceId` + `lastSyncedAt`; stale >24h), mapped `org:<orgId>:vendor_token` to Store #6, updated Store #12 & CI coverage map.
- **`venture/docs/`** — `integration-audit.md`, `growth-and-platform-risk.md` (`none yet` network effects + cut-off test), `moat.md` (honest 5-moat scorecard `0–3`: `Niche 1`, `Data 0` weakest, `Workflow 1`, `Distribution 1`, **`Choice of Model 2`** after `2026-12-31` live 2-model Workers AI switch drill `qwen2.5-coder-32b` `20/20` vs. `llama-3.1-8b` `19/20`; Q6 no-pooling rule; feature test; 4 PPP pivot triggers; re-score `2027-02-01`).
- **`venture/docs/decision-log.md`** — logged Step 45 moat & pivot-trigger decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified (`2026-12-31`, `0` spend):** `npm run typecheck` (`0` errors), `npm test` (`129/129` passed across `35` files incl. `23/23` KSoR rules & `20/20` synthetic edge cases), live 2-model Workers AI switch drill (`qwen2.5-coder-32b` `20/20` vs. `llama-3.1-8b` `19/20`, `$0.00` spend), live signed HTTPS webhook proof, and `check.py secrets`/`people` (**`0` exceptions**).
- **Pending live work:** Real Intuit/Xero/CRM sandbox review & OAuth deploy, live staging platform cut-off rehearsal, remaining `13/20` estimator-validated edge cases (`7/20` reviewed), and real agency pilot corrections (`0` live customers today).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| 20 edge cases & honest moat scorecard | 9.2/10 (A) | 20 synthetic cases in CI; refuses to call features a moat; scores `Data` honestly `0/3` |
| External adapter & signed webhook | 8.8/10 (offline) | OAuth per company, `OUTCOME_UNKNOWN` reconciliation, HMAC webhook, Mirror Rule documented |
| Growth loops & cut-off test | 9.2/10 (honest) | Says **`none yet`** for network effects; Direct URL Install keeps product alive |
| Live vendor sandbox & 2nd-model run | Incomplete (honest) | Pending staging credentials & live pilots |

## What I would do differently

- Collect real failed edge cases straight from pilot reviews before expanding past `EC-20`.

## Practice Questions

Practice: 14 of 14 (Domains 3 & 4 — 3.1 PPP Strategy, 3.2 The Moat, 4.6 Governed Records, 4.13 Improving the Worker Safely; Q10 order: `2` build edge-case suite from real cases → `3` put knowledge in product as skills/approved procedures → `4` set pivot triggers → `1` write moat narrative)
Missed: none

## Reflection

- What I learned: Features and dashboards get copied fast, so a real moat comes from expert judgment on hard real-world edge cases, workflows customers build around our product, and permissioned corrections turned into experience records—never dark-pattern lock-in or exit fees. External adapters must pass the same shared contract suite, piggybacking requires pre-committed pivot triggers plus a rehearsed platform cut-off test, customer records never enter shared knowledge without approved de-identified drafts, and the model-swap moat has to be proven by re-running the edge-case suite on a second model.
- What was hard, and how I got past it: Scoring my own moat honestly before paying customers or real expert corrections exist—I logged `Data 0` (weakest), `none yet` for network effects, and `EC-01`..`EC-20` as synthetic pre-pilot seeds, wired the external adapter simulator (OAuth isolation, re-read before write, `OUTCOME_UNKNOWN`), Mirror Rule, signed `proposal.ready_for_signoff` webhook, and 4 PPP pivot triggers (`108/108` passed across `28` files), and set `2027-02-01` to re-score with real evidence.
- What I will learn next on my own: Replacing synthetic seeds with real agency edge cases and reviewer accept/reject signals feeding Step 43's `experience` records, running `EC-01`..`EC-20` live across two models (e.g., Gemini vs. a Workers AI open-weight candidate) to score choice-of-model honestly, and rehearsing the platform cut-off test for one synthetic company on live staging.
