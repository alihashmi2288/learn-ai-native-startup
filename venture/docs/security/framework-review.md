# Framework Review & Remediation Sequence — ScopeBrim (`venture/docs/security/framework-review.md`)

> **Important:** This document is **preparation work only** — it is **not** a SOC 2 certification, audit opinion, GDPR compliance attestation, or legal advice. Before claiming compliance with any framework, a qualified external auditor or lawyer must review the live deployed system.

## 1. Framework Choice & Why

- **Primary framework:** **SOC 2 (Trust Services Criteria — Security, Availability, Confidentiality)**, paired with **GDPR baseline principles** for EEA / Switzerland / UK agency clients.
- **Why this fits ScopeBrim's buyers:** Independent web devs and 1–10 person digital agencies (operating across PKT, UAE, UK, EU) are not HIPAA healthcare entities; their corporate buyers ask first about multi-tenant isolation, audit trails, AI provider data handling, retention, and deletion.
- **Current status:** **Not certified.** ScopeBrim is pre-launch (`HOLD` on Step 27 PMF verdict), building real controls into the repo before any paid customer signs.

## 2. Control Mapping (Product Evidence vs. Gaps)

| Control ID | Criterion | Expected Safeguard | Where Product Meets It (or Gap) | Status |
| --- | --- | --- | --- | --- |
| **CC6.1** | Logical access & tenant walls | Every query and store isolated to verified company ID | `venture/product/src/auth/tenant.ts`, `venture/product/src/search/retrieval.ts` (`PGVECTOR_MIGRATION_SQL`), `venture/product/test/cross-tenant/all-stores.test.ts`, `venture/product/docs/stores.md` (12 stores) | Offline verified (`GAP G-01`: live Neon RLS deploy pending) |
| **CC6.2** | Role checks & revoked access | Re-check membership/role on every action & long-work step | `venture/product/src/auth/tenant.ts` (`ROLE_PERMISSIONS`), `venture/product/src/mcp/long-work.ts`, `venture/product/test/tenant/customer-door.test.ts` | Offline verified |
| **CC6.3** | Regular access reviews | Monthly per-company list of users & roles for owner sign-off | `venture/product/src/security/compliance-controls.ts` (`generateMonthlyAccessReview`), `venture/product/test/security/compliance-controls.test.ts` | Offline verified (`GAP G-02`: live monthly email dispatch pending) |
| **CC6.7** | Secrets & PII hygiene | Zero secrets in Git; mask personal text before model/embedding | `venture/product/src/privacy/filter.ts` (`maskTextFailClosed`), `venture/product/test/privacy/canary.test.ts`, `venture/product/src/search/retrieval.ts` | Offline verified (`GAP G-03`: live Container host on Workers Paid pending) |
| **CC7.2** | Append-only audit logging | Record record actions (DSoR) + sign-in/role/export/delete/admin events | Record actions: `venture/product/src/dsor/` (single source, no duplicate). Auth/admin events: `venture/product/src/security/compliance-controls.ts` (`AdminAuditLog`) | Offline verified |
| **CC8.1** | Change management & CI | Automated typecheck, tests, and debt guards on every push/PR | `.github/workflows/scopebrim-ci.yml`, `venture/product/docs/deploy.md` | Active |
| **C1.2** | Retention & deletion | Explicit retention limits per data class + automated purge | `venture/product/src/privacy/deletion.ts`, `venture/product/src/security/compliance-controls.ts` (`RETENTION_POLICIES`, `runScheduledRetentionJob`), `venture/product/docs/deletion.md` | Offline verified (`GAP G-04`: live Cron trigger deploy pending) |
| **GDPR Art. 28** | Subprocessor transparency | Maintain current list of processors & model providers | `venture/docs/security/subprocessors.md` | Documented (`GAP G-05`: signed DPAs & Paid Services tier required before EEA/CH/UK users) |
| **CC3.2** | Vulnerability & risk management | Dependency audit, red-team eval, human security review | `venture/docs/security-review.md` (`F-01`–`F-06`, dev-only `vitest` advisory accepted until `2027-01-15`) | `GAP G-06`: external human review & live Promptfoo red-team pending |

## 3. Remediation Sequence (Prioritized by Deal Impact)

1. **P0 — Before any real customer data (`G-01`, `G-05`, `G-06`):** Deploy staging with live Neon forced RLS + separate secrets, upgrade to Paid Services tier for EEA/CH/UK data, run live Promptfoo red-team, complete external human security & lawyer review of `privacy-notice.md` / `pilot-terms.md`.
2. **P1 — Before first paid pilot (`G-02`, `G-03`, `G-04`):** Wire Cloudflare Cron for `runScheduledRetentionJob()` and monthly `generateMonthlyAccessReview()`, and deploy the Step 31 Privacy Filter Container (`standard-1`, 4 GiB) on Workers Paid.
3. **P2 — Before enterprise/reseller deals:** Upgrade dev dependency `vitest` before `2027-01-15`, sign DPAs with subprocessors, and engage an external auditor only once customer revenue justifies SOC 2 Type I.
