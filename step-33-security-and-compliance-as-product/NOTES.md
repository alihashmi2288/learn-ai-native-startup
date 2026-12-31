Done when: ScopeBrim maps its controls honestly to SOC 2 + GDPR baseline (not certified), builds owner-only append-only admin audit logging, monthly access reviews, and scheduled data retention into `venture/product/`, publishes evidence-backed security/subprocessor/questionnaire docs in `venture/docs/security/`, and keeps them current on every release via `deploy.md`.

# Step 33 — Security and Compliance as Product Work

## What I built

- **`venture/docs/security/`**
  - `framework-review.md` — SOC 2 + GDPR baseline mapping (`CC6.1`–`CC8.1`, `C1.2`, `GDPR Art. 28`, `CC3.2`), exact code/doc citations, honest gaps (`G-01`–`G-06`), P0→P2 remediation sequence, explicit **not a certification or legal opinion** notice.
  - `security-page.md` — plain-words customer security overview including non-certified status, Step 31 privacy filter described as measured defense-in-depth (never anonymization, Container host noted as subprocessor), and honest retention/deletion limits.
  - `subprocessors.md` — Cloudflare (incl. Workers AI / Containers host), Neon, Google Gemini API (synthetic-only free tier; Paid Services gate before real EEA/CH/UK data), optional future Anthropic/OpenAI, Meta/WhatsApp, planned Stripe (Step 37), each linked to official trust docs.
  - `questionnaire.md` — 15 standard procurement questions, every answer pointing to repo evidence or marked **`GAP`**.
- **`venture/product/src/security/compliance-controls.ts`**
  - `AdminAuditLog` — append-only, frozen records for sign-ins, role changes, exports, deletions, and admin actions (does **not** duplicate DSoR record-action audits). `readForOwner()` restricts reads to `owner` role inside `ctx.companyId`.
  - `generateMonthlyAccessReview()` — owner-only monthly member/role confirmation report scoped strictly to `ctx.companyId`.
  - `RETENTION_POLICIES` & `runScheduledRetentionJob()` — finite windows for every data class (zero `"forever"` prompt logs), purging expired placeholders and logs while preserving append-only audit/decision IDs.
- **`venture/product/test/security/compliance-controls.test.ts`** — 3 Vitest tests covering owner-only cross-tenant audit log isolation, monthly access review isolation, and scheduled retention purge.
- **`venture/product/docs/deploy.md`** — added per-release check to update `security-page.md`, `subprocessors.md`, and `questionnaire.md`.
- **`venture/docs/decision-log.md`** — recorded Step 33 decision (`Who decided: Me`).

## Offline vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend):** `npm run typecheck` (`0` errors) and `npm test` (**76/76 passed** across **15 test files**, `3.60s`).
- **Pending live/external work (`GAP G-01`–`G-06`):** Live Neon RLS deploy, monthly access-review email dispatch, Workers Paid `standard-1` privacy-filter Container, daily Cron retention trigger, signed DPAs, live Promptfoo red-team, external human security & lawyer review.

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Honest framework mapping & gaps | 9.2/10 (A) | `framework-review.md` explicitly states **not certified** and sequences `G-01`–`G-06` |
| Product controls built & isolated | 9.2/10 (A) | `AdminAuditLog`, `generateMonthlyAccessReview()`, `runScheduledRetentionJob()` + owner-only cross-tenant tests |
| Evidence-backed customer docs | 9.2/10 (A) | Every claim in `security-page.md`, `subprocessors.md`, `questionnaire.md` cites repo files or marks `GAP` |
| External auditor / live deploy | Incomplete (honest) | Pre-launch; required before accepting paid customer data |

## What I would do differently

- Wire the Cloudflare Cron trigger for retention and access review directly into staging the moment the first pilot sponsor signs.

## Practice Questions

Practice: 11 of 11 (Domain 5, Trust: Security, Compliance and Honest Evidence — 5.2 Compliance and Enterprise Readiness)
Missed: none

## Reflection

- What I learned: Buyer security questionnaires and frameworks work best when treated as product engineering—building append-only audit logs, in-product access reviews, and bounded retention rules (especially never keeping AI gateway/prompt logs forever), listing model providers in the subprocessor list, and versioning the security page and questionnaire answers in Git so they stay accurate every release. An agent's framework mapping is prep work only; I shouldn't claim "compliant" or "certification-ready" without qualified human review and real certification.
- What was hard, and how I got past it: Being completely plain about what ScopeBrim does and doesn't have right now—keeping certification status honest (not certified, stating which controls exist and what the plan is), listing every AI/cloud subprocessor that touches customer data, and flagging adviser-reviewed frameworks (especially for PKT/UAE/UK/EU agency buyers) as pending rather than relying on the coding agent's mapping.
- What I will learn next on my own: Reviewing the security page, subprocessor list, retention windows, and framework-control mapping with a qualified adviser before taking paid enterprise or regulated-sector agency pilots—and exercising the in-product access review and audit-log exports against live staging data.
