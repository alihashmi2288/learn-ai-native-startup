Done when: ScopeBrim searches company policy documents and approved KSoR rules by meaning and exact words under forced RLS, masks personal data before embedding, cites document/line/version or abstains cleanly, never returns another company's passage or an unapproved draft, and passes a 22-question retrieval eval in CI.

# Step 32 — Search by Meaning: Answers That Cite or Abstain

## What I built (inside `venture/product/`)

- **`evals/retrieval.jsonl`** — 22 fixed questions across two synthetic companies (`comp-a` Harbor Studio, `comp-b` Crescent Digital):
  - 15 answerable questions (including paraphrases and exact supplier/vendor codes `SUP-4471`, `HST-902`)
  - 5 unanswerable questions expecting `abstain`
  - 2 cross-tenant questions where Company B's passage is the closest match (Company A must abstain and never see B's doc)
- **`src/search/retrieval.ts`**:
  - `PGVECTOR_MIGRATION_SQL`: Neon `pgvector` extension, `documents` & `passages` tables (`org_id`, `line_start`, `line_end`, `text`, `embedding vector(1024)` for `bge-m3`, `tsv` generated full-text column, `FORCE ROW LEVEL SECURITY`, HNSW cosine + GIN full-text indexes), and read-only `knowledge_passages` table.
  - Deterministic 1,024-dim offline test embedder (`embedTextOffline`, Field Guide F4 pattern) for zero-key CI.
  - Idempotent `ingestDocument()` passing every document through Step 31's `maskTextFailClosed()` before splitting/embedding (fails closed if privacy filter is unavailable; re-ingesting identical content writes `0` duplicates).
  - `publishApprovedKsorRules()` admitting **only** `status === "approved"` rules (drafts are skipped and never searchable).
  - Hybrid `searchDocuments()` combining cosine similarity (`0.55`) + lexical/code score (`0.45`), strictly scoped to verified `ctx.companyId`, citing document + line range (or expert rule + version), flagging `REVIEWER_CHECK_RECOMMENDED` when both customer policy and approved KSoR rule match, and abstaining plainly below `0.24`.
- **`test/search/retrieval.test.ts`** — 7 Vitest tests covering migration SQL, idempotency, privacy-before-embedding & fail-closed behavior, hybrid code match (`SUP-4471`), cross-tenant isolation when B is closest, draft exclusion & approved version citation, and full `evals/retrieval.jsonl` CI check.
- **`venture/product/docs/stores.md` & `src/privacy/deletion.ts`** — added Store #12 (`documents`, `passages`, read-only `knowledge_passages`) under `FORCE ROW LEVEL SECURITY` (`org_id`), wired `test/search/retrieval.test.ts` into the CI map, and added optional `searchStore` cleanup + `verifiedEmpty.searchPassagesRemaining` to `deleteCompanyWithLineage()`.
- **`venture/docs/decision-log.md`** — recorded Step 32 decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend, zero keys):** `npm run typecheck` (0 errors) and `npm test` (**73/73 passed** across **14 test files**, `3.01s`), including the 22-question `evals/retrieval.jsonl` CI check (`>=85%` recall, `>=85%` abstention, `0` cross-tenant leaks).
- **Pending live staging deploy:** Connecting live Neon `pgvector` + Workers AI `@cf/baai/bge-m3` binding and capturing `claude.png` / `chatgpt.png` cited-answer & abstention screenshots.
- **Cost estimate (for Step 36):** `bge-m3` on Workers AI gives `10,000` free neurons/day (~20 policy docs / `40,000` tokens once ⇒ `$0.00/mo` within free allowance).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Tenant isolation in search | 9.2/10 (A) | Cross-tenant test verifies Company A abstains even when Company B's passage is closest |
| Cite-or-abstain & hybrid search | 9.2/10 (A) | `SUP-4471` exact match + paraphrased queries cite doc/line; 5 unanswerable Qs abstain |
| Privacy & draft gating | 9.2/10 (A) | Step 31 canary masked before embedding; filter failure blocks ingest; draft KSoR never indexed |
| Live connector evidence | Incomplete (honest) | `claude.png` / `chatgpt.png` pending live staging deploy |

## What I would do differently

- Write the retrieval question set even closer to messy real client phrasing collected from Step 12 interviews once live discovery resumes, and re-tune the `0.24` threshold directly against live `bge-m3` cosine scores.

## Practice Questions

Practice: 10 of 11 (Q8 check: 82/12/6 → 88/4/8 out of 100 = +6 right, −8 abstained, +2 wrong)
Missed: Q11 — Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution). Correct answer: **C** (ingest runs in the background through a retry-safe Workflow, not inside the model context).

## Reflection

- What I learned: Semantic search (`pgvector`) finds meaning even when wording differs, while keeping embeddings in the same Neon Postgres database under the same forced RLS puts retrieval inside existing tenant walls. Good RAG stays trustworthy through hybrid search for exact codes/names, chunk-level passages with document/line (and approved-rule version) citations, abstaining when nothing clears the threshold, admitting only approved rules (never drafts), running a fixed retrieval eval in CI tracking right/abstained/wrong separately, and ingesting large uploads through a retry-safe Workflow.
- What was hard, and how I got past it: Keeping retrieval honest when all 20 ScopeBrim KSoR rules are still `status: draft` and no live `bge-m3` Workers AI / Neon `pgvector` instance is deployed yet—I filtered drafts out strictly in code (abstaining rather than citing unapproved rules), tested hybrid matching, citations, cross-tenant refusal, and Workflow ingestion locally with fixtures, and left live `bge-m3` embedding benchmarks clearly marked pending.
- What I will learn next on my own: Running the fixed retrieval eval against live Neon `pgvector` and Workers AI `bge-m3` embeddings on realistic ScopeBrim client briefs and rule codes (checking right vs. abstained vs. wrong to tune the similarity threshold), and repeating the check once my first human-reviewed KSoR rules move from `draft` to approved.
