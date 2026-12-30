# Data Protection, Privacy Filter & Deletion (`venture/docs/product/data-and-deletion.md`)

> Written for customer teams and procurement reviewers. See full details in `venture/docs/security/security-page.md`, `venture/docs/security/subprocessors.md`, and `venture/product/docs/privacy-filter-eval.md`.

## Where Your Data Lives & Who Processes It
- **Primary database & search:** Neon PostgreSQL + `pgvector` (`FORCE ROW LEVEL SECURITY` on tenant tables). Every workspace has an isolated `company_id`.
- **Subprocessors (full current list in `venture/docs/security/subprocessors.md`):** Cloudflare (edge, Workers, DOs, Workflows, R2, AI Gateway, Containers host), Neon (Postgres/pgvector), Google (Gemini API — **free tier strictly synthetic only; Paid Services required before real briefs**), Meta (optional WhatsApp notifications), Stripe (planned billing — zero card data touches ScopeBrim or chat), plus future optional routed providers (Anthropic/OpenAI).
- **Important:** Model providers **process data during inference** and are always listed in `subprocessors.md`.

## Step 31 Privacy Filter (What It Does & Honest Limits)
- Before text is split into search passages or embedded, it passes through `venture/product/src/privacy/filter.ts` (fixed-format regex rules + self-hosted OpenAI Privacy Filter model design targeting a `standard-1` 4 GiB Cloudflare Container).
- If the filter is unavailable, ingestion **fails closed** (writes zero rows).
- **Not anonymization:** Per `venture/product/docs/privacy-filter-eval.md`, this is a measured defense-in-depth layer — **not** anonymization or a legal compliance guarantee. Expected misses include **uncommon PK/UAE romanized names**, **non-Latin scripts (Arabic/Urdu)**, and **custom credential formats**. Live 100-text regional recall measurement is **`[PENDING Workers Paid plan / local ~1 GB model run]`**.

## Retention & Deletion
- Temporary placeholder mappings: **auto-purged after 7 days**.
- ID-only operational / AI Gateway logs: **30 days** (zero raw client briefs in logs).
- Mutable workspace docs, R2 files, caches, embeddings, and learning tables: **deleted within 24 hours on request** (or pilot + 30 days after contract end).
- Append-only audit/decision IDs: **1 year** (personal content erased via appended `ERASURE RECORD` rather than rewriting history).
- **Honest limit (`notDeleted[]`):** External copies on Meta/WhatsApp and past unpaid-tier provider logs **cannot** be force-deleted by ScopeBrim; every deletion report discloses them explicitly.
