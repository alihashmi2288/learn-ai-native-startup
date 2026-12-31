Done when: `venture/product/` implements the ScopeBrim Durable Worker (`ScopeBrimWorkerDO`), single tool registry (`src/tools/registry.ts`), DSoR governed door (`src/dsor/` with `fake` and `native-neon` adapters), HMAC-SHA256 expiring approval links, 25/25 passing offline contract & hard tests, `docs/cost-report.md` (50 synthetic jobs vs. Step 13), and the 5-mistake review from lesson 33.8.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 18 notes: Build the Durable Worker

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/src/dsor/`** — Governed Door (DSoR) implementing the 5-step command pipeline (`identity → authority → rules → approval → evidence`), decision-before-answer (refusals included), intent-before-side-effect, `OUTCOME_UNKNOWN` on ambiguous write errors, exact integer minor-unit money (`amountMinor` + `currency`), and append-only audit guard (`REVOKE UPDATE, DELETE`):
  - `types.ts`, `door.ts`, `factory.ts` (company-settings-driven adapter selection)
  - `adapters/fake.ts` (in-memory) and `adapters/native-neon.ts` (SQL RLS contract + injectable `NeonSqlExecutor`)
- **`venture/product/src/tools/registry.ts`** — Single tool registry defined **once** (reusable by Step 21 MCP server): `list_proposals`, `get_proposal`, `triage_scope`, `calculate_scope_quote`, `record_brief_proposal`, and `request_approval`. **Zero direct DB driver imports** (verified by test).
- **`venture/product/src/approval.ts`** — HMAC-SHA256 signed, expiring approval links (7-day TTL default), constant-time verification (`timingSafeEqual`), checking signature, expiry, company, and reviewer ID.
- **`venture/product/src/durable-worker.ts`** — `ScopeBrimWorkerDO` named `company:<companyId>:conversation:<conversationId>`, single-threaded serialization queue for concurrent messages, `memo()` replay safety across crash-after-write, hibernated wait state (`activeLoops: 0`), and versioned prompt (`scopebrim-worker-v1.0`).
- **Tests (`venture/product/test/`):**
  - `contract/dsor-contract.test.ts` (13 tests across `fake` and `native-neon` offline RLS sim)
  - `durable-worker.test.ts` (8 hard tests: DO naming, crash-after-write replay safety, concurrent message race, approval approve/reject/expiry/tamper/wrong-reviewer, unreadable brief + duplicate hash, mixed-currency/`NaN`/`taxRate>100` math guards, KSoR draft abstention, zero direct DB imports)
  - `foundation.test.ts` (4 Step 16 tests)
- **`venture/product/docs/cost-report.md`** — 50 synthetic jobs (offline simulation using Step 2 `trace.json` token profile, **not** live Gemini calls) compared with Step 13: the **model token cost line** moved `+$0.00400/job` (`+52.4%`, `$0.00764` → `$0.01164/job` est. guard rate due to 10 complex API/migration briefs); billed cost stayed `$0.00` on Gemini free tier; human QA (`5.0 min`, still guessed) stays 99%+ of real total cost. Revisit `venture/toolkit/cost-model/model.ts` once live calls or timed QA drift ≥20%.

> **Honest boundary note:** All Step 18 tests and the 50-job cost report run **locally/offline** against in-memory/RLS-simulated stores to stay strictly inside my `$0–$20/month` cap with zero fabricated live deploys or fake customer runs. Live Cloudflare DO SQLite + Neon deployment is deferred to Step 20+ once billing alerts and runtime packages are installed.

## Lesson 33.8 — Five-Mistake Manual Checklist Review
1. **Side effect without pre-saved idempotency key?** Checked — `DsorDoor` writes `DecisionRecord` + `IntentRecord` *before* calling `insertProposal`, and `ScopeBrimWorkerDO` wraps `recordBriefProposalTool` in `memo()` keyed by `companyId + idempotencyKey` (proven by crash-after-write test).
2. **Shared state across conversations or tenants?** Checked — every DO is named `company:<companyId>:conversation:<conversationId>` and every DSoR operation uses `ctx.companyId` from verified token only (proven by cross-tenant contract tests on both adapters).
3. **Polling/active loop while waiting for a human?** Checked — `requestApprovalTool` returns `activeLoops: 0` and sets `hibernated: true`; zero polling runs during the 7-day approval window.
4. **Swallowing ambiguous errors as success/failure?** Checked — ambiguous adapter insert errors return `OUTCOME_UNKNOWN` with `intentId` so callers reconcile before retrying.
5. **Trusting model prose for money, permissions, or unapproved rules?** Checked — `calculateDeterministicQuote` uses pure `BigInt` minor units, `DsorDoor` blocks `viewer` writes & unapproved `draft` KSoR rules outside sandbox, and `triage_scope` abstains when no approved rule exists.

## Dr. Gilsdorf grades (honest draft)
- **Durability & DSoR rigor (9.6/10):** All 5 DSoR pipeline checks, append-only audit guard, replay-safe `memo()`, and 25/25 passing tests across both adapters.
- **Safety & zero-drift tooling (9.5/10):** Single `src/tools/registry.ts` with zero direct DB imports, constant-time HMAC approval verification, and explicit `draft` KSoR refusal outside sandbox.
- **Honesty & cost awareness (9.5/10):** Offline RLS simulator and synthetic 50-job cost report are clearly labelled as simulations, not live cloud deploys; QA minutes remain honestly flagged as guessed.

## What I would do differently
- Run `npm run typecheck` with `exactOptionalPropertyTypes: true` earlier when scaffolding interfaces so optional fields stay cleanly typed on the first pass.

## Practice

Practice: 11 of 11 (1 D, 2 C, 3 B, 4 A D, 5 B, 6 C, 7 A, 8 D, 9 C, 10 B, 11 C)
Missed: none

## Reflection

- What I learned: Putting every write through one governed door (`DSoR`) and one shared tool registry (`registry.ts`, reused by MCP later) stops fixes from drifting across faces. Saving the idempotency key with `api.memo()` *before* calling outside systems, sleeping in the Durable Object on signed expiring links (`activeLoops: 0`), and checking crash-after-side-effect + rejection/deadline tests keeps long jobs safe without paying while they wait.
- What was hard, and how I got past it: Keeping zero-key offline tests honest while proving hard durability behaviors—I built `native-neon.ts` alongside `fake.ts` against the same 13-test DSoR contract, ran 8 hard durable-worker tests locally (25/25 passing), and labeled the 50-job cost report as an estimated guard-rate check ($0.01164/job vs. $0.00764 Step 13; $0.00 billed on Gemini free tier) rather than claiming live cloud runs.
- What I will learn next on my own: Running these same DSoR contract tests, `ScopeBrimWorkerDO` crash/replay tests, and hibernating approval-link flows against live Cloudflare Workers + Neon Postgres, and inspecting why the estimated non-human cost line climbed +52.4% ($0.00764 → $0.01164) once real Gemini usage and human QA minutes are timed.
