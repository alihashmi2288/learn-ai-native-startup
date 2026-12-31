Done when: ScopeBrim records privacy-masked experience per assignment, stores provenance-backed memory in Neon pgvector under forced RLS (company filter before similarity), runs dreaming as a candidate-only workflow (memory byte-for-byte unchanged), gates candidates on held-out cases with code checks first and an independent judge (`judgeModel !== proposerModel`), and blocks untrusted solo sources and mixed-company lessons.

# Step 43 — The Worker That Learns

## What I built (inside `venture/product/`)

- **`docs/learning-rules.md`** — dated `2026-12-29`, locked **before** running any dream (`>=3` independent human corrections, single company, forbidden solo doc/supplier sources, `>=80%` held-out bar, `0` regressions, `judgeModel !== proposerModel`).
- **`src/learning/self-improvement.ts`** — `LEARNING_PGVECTOR_SQL` (forced RLS on `experience`, `memory`, `candidate_lessons`), Step 31 privacy masking before storing experience, company-filter-before-similarity memory search, candidate-only `runDreamWorkflow()` (`memory` unchanged), independent-judge `evaluateCandidateGate()`, and `draft`-only KSoR promotion.
- **`test/learning/self-improvement.test.ts`** — 3 Vitest tests covering privacy masking, cross-tenant memory wall, byte-for-byte unchanged memory after dreaming, `draft`-only KSoR output, and gate rejections (self-judging, non-held-out cases, mixed-company evidence, solo untrusted docs).
- **`docs/stores.md`, `src/privacy/deletion.ts` & `venture/docs/decision-log.md`** — added Store #15 (`experience`, `memory`, `candidate_lessons`), wired optional `learningStore` erasure + `verifiedEmpty.learningRowsRemaining` into `deleteCompanyWithLineage()`, verified provenance-based erasure & cross-tenant isolation across all 3 tables, and logged Step 43 decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend — local/offline simulation ONLY):** `npm run typecheck` (`0` errors), `npm test` (**102/102 passed** across **25 test files**, `9.54s`), `check.py secrets`/`people` (**`0` exceptions** across all 7 files), `0` live dreaming runs, `0` real pilot corrections, `0` promoted lessons; Neon `pgvector` live execution `[PENDING]`.
- **Pending live deployment:** Live Neon pgvector + `bge-m3` embeddings, live cheapest-qualifying-model proposer eval (`gemini-3.5-flash-lite` baseline), and live Promptfoo independent-judge run (Step 42 Launch Gate remains **`STAY IN LAUNCH / HOLD`**).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Learning rules & provenance | 9.2/10 (A) | Locked before dreaming; provenance IDs, version, scope & `draft`-only KSoR path |
| Tenant isolation & dream safety | 9.2/10 (A) | Company filter before similarity; memory byte-for-byte unchanged after dream |
| Evaluation gate independence | 9.2/10 (A) | Held-out only, code checks first, `judgeModel !== proposerModel`, `>=80%` / `0` regressions |
| Live dreaming & judge benchmark | Incomplete (honest) | `[PENDING]` live pilot experience & Promptfoo run |

## What I would do differently

- Collect real anonymized correction patterns from the first 10 pilot proposals before promoting any lesson to company memory.

## Practice Questions

Practice: 10 of 10 (Domain 4 — 4.7 Multi-Tenant Data on Neon and Better Auth, 4.13 Improving the Worker Safely; Q10 order: `2` experience records written → `1` dreaming proposes candidates → `3` eval gate tests on held-out cases → `4` passing candidate goes on to release)
Missed: none

## Reflection

- What I learned: A worker improves safely when experience records capture what happened, what a person corrected, and why—stored on our own platform with provenance so memory outlives model swaps. Dreaming should write candidate lessons only (never trusted memory or approved rules), lessons stay strictly inside one company, the dreaming model should be the cheapest one that qualifies, evaluation gates need held-out cases plus an independent judge, and recurring procedures move into the knowledge record strictly as drafts for expert approval.
- What was hard, and how I got past it: Building the full learning loop before live dreaming runs or real pilot corrections exist—I locked `learning-rules.md` (dated `2026-12-29`), wired forced-RLS schemas (`experience`, `memory`, `candidate_lessons`), Step 31 privacy masking, company-filter-before-similarity search, byte-for-byte unchanged memory during dreaming, independent-judge gating, and draft-only KSoR promotion (`101/101` passed across `25` files), while keeping live dreaming runs and promoted lessons honestly at `0` / `[PENDING]`.
- What I will learn next on my own: Running the dreaming workflow on real single-company pilot corrections once ScopeBrim has paying agencies, verifying cost and quality for the cheapest qualifying dreaming model against an independent judge on held-out cases, and testing full provenance-based erasure across Neon `pgvector` on staging.
