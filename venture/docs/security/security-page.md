# ScopeBrim Security Overview (`venture/docs/security/security-page.md`)

> **Certification status:** ScopeBrim is **not SOC 2 certified** (pre-launch stage). This page states honestly what controls exist in code today, what runs on our own infrastructure, and what is still planned before live customer data is accepted.

## How Your Data Is Kept Apart
- Every customer workspace has a unique company ID verified from your signed-in session — never from chat text or tool arguments.
- Postgres tables (`proposals`, `dsor_*`, `case_records`, `usage_events`, `placeholder_mappings`, `documents`, `passages`) enforce **`FORCE ROW LEVEL SECURITY`** so cross-tenant reads fail at the database level.
- Search by meaning (`pgvector`) runs inside the **same database** under the same tenant rules. Automated tests in CI verify Company A receives zero passages from Company B, even when Company B has the closest match.

## Encryption & Secrets
- Transport encryption: TLS in transit across web, MCP connector (`/mcp`), and API (`/api/v1/`) routes.
- Secrets (API keys, HMAC signing keys, DB credentials) live in Cloudflare Worker secrets outside Git, separated between staging and production.
- API keys issued to customers are stored as **SHA-256 hashes only** and can be revoked immediately.

## Privacy Filter (Measured Control — Not Anonymization)
- Before customer text is split into search passages or sent to embedding pipelines, it passes through ScopeBrim's single privacy module (`venture/product/src/privacy/filter.ts`).
- It combines fixed-format rules (emails, phone numbers, account numbers, API secrets) with a self-hosted privacy-filter model design. If the filter is unavailable, ingest **fails closed** and writes zero rows.
- **Honest limit:** Per `venture/product/docs/privacy-filter-eval.md`, this is a measured defense-in-depth layer — **not** anonymization or a compliance guarantee. Regional name/script recall still requires live 100-text evaluation before production reliance.
- Because the model runs inside our own infrastructure rather than a third-party detection API, the privacy filter itself is **not** a separate subprocessor — only the **Cloudflare Containers host** is.

## Audit Logging & Access Reviews
- **Record actions** (quotes, proposals, approvals, writes) are audited once through our governed door (`DSoR`, append-only).
- **Administrative & auth events** (sign-ins, role changes, exports, deletions, admin actions) are recorded in a separate append-only `AdminAuditLog` readable **only by the company's owner**.
- A **monthly access review** lists every user and role for each company so owners can confirm or remove stale access.

## Retention & Deletion
- Temporary placeholder mappings expire after **7 days**.
- ID-only operational logs expire after **30 days** (zero raw client briefs stored in logs).
- Mutable workspace documents, R2 files, caches, and search embeddings are deleted within **24 hours** on request (or pilot + 30 days after ending).
- Append-only audit/decision IDs are preserved for **1 year** (personal content is erased via an appended `ERASURE RECORD` rather than rewriting history).
- External platforms (Meta/WhatsApp message copies and unpaid-tier model-provider logs) **cannot** be force-deleted by us — we disclose those honestly on every deletion report.

## Reporting a Security Problem
- `[PENDING: configure dedicated security@scopebrim.<domain> inbox before accepting live pilot users.]`
- Live system status & incident updates: `venture/docs/security/status-page.md` (public hosted URL pending launch).
