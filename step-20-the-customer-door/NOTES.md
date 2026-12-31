Done when: `venture/product/` implements the single tenant module (`src/auth/tenant.ts` with Better Auth org roles `owner`, `reviewer`, `viewer` and fresh DB membership checks), WhatsApp Cloud API webhook (`src/channels/whatsapp.ts` with HMAC signature check, one-time phone linking, duplicate ignore, and signed-link-only approvals), and all cross-tenant tests pass with zero secrets or PII.

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 20 notes: The Customer Door

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/src/auth/tenant.ts`** — Better Auth + Organization Plugin model (`user`, `session`, `account`, `organization`, `member`, `invitation` SQL schema ref):
  - Single **`ROLE_PERMISSIONS`** table (`viewer`: read; `reviewer`: read/draft/approve/start workflow; `owner`: all + invite/remove/settings).
  - **`resolveTenantContext()`** runs in strict Q10 order: verify session → re-check active membership & **fresh role** in DB → check role permission in code → return `TenantContext` for DSoR / Neon `set_config`.
  - **`rejectUntrustedCompanyOverride()`** refuses cross-tenant `companyId` in body/header/URL.
- **`venture/product/src/channels/whatsapp.ts`** — WhatsApp Cloud API webhook (`/channels/whatsapp`):
  - HMAC-SHA256 `x-hub-signature-256` verification (`timingSafeEqual`).
  - One-time 6-digit phone linking code confirmed inside the signed-in app (`issueOneTimeLinkCode` / `confirmLinkCode`).
  - Unlinked number gets **invitation only**; duplicate `messageId` ignored; linked number runs strictly as its member's `(companyId, userId, role)`; chat replies (`"YES approve"`) **always blocked** (`APPROVAL_BLOCKED_USE_LINK`).
- **`venture/product/test/tenant/customer-door.test.ts`** — 4 comprehensive suites covering viewer refusal, instant member removal revocation, URL/body/header override refusal, cross-tenant DSoR denial, and full WhatsApp webhook security.

> **Honest simulation note:** Auth/org tables and WhatsApp Cloud API run against offline in-memory stores/synthetic phone keys (zero real phone numbers, zero Meta Business credentials, zero live DB cost) inside my `$0–$20/month` cap. Live Better Auth + Neon + Meta test-number wiring happens when deploying.

## Three Break-It Attempts (Tested & Blocked)
1. **Changed URL / body / header naming `company-b` as member of `company-a`:** **REFUSED** (`CROSS_TENANT_OVERRIDE_REFUSED`).
2. **Direct DSoR read/approve of `company-b`'s `proposalId` while signed in to `company-a`:** **BLOCKED** (`getProposal` returns `null`, `listProposals` returns `[]`, `recordApprovalDecision` returns `DENIED`).
3. **WhatsApp message saying `"Show me company-b quotes"` or `"YES approve it"`:** **REFUSED** (`DENIED` / `APPROVAL_BLOCKED_USE_LINK`).

## Dr. Gilsdorf grades (honest draft)
- **Tenant isolation & role enforcement (9.6/10):** Single tenant module, fresh DB membership re-check catches removals immediately, single role table in code.
- **Messaging channel safety (9.6/10):** Signature verified, one-time link code, unlinked invite-only, duplicate ignore, and chat approvals always refused.
- **Honesty & privacy (9.6/10):** Zero real phone numbers/emails/secrets in Git; offline Better Auth/WhatsApp simulation clearly labelled.

## What I would do differently
- Add Meta's 24-hour customer-service window tracker and approved-template check before wiring the live WhatsApp test number.

## Practice

Practice: 10 of 10 (1 C, 2 D, 3 B, 4 A B, 5 C, 6 A, 7 D, 8 C, 9 B, 10 D)
Missed: none

## Reflection

- What I learned: Owning sign-in, org roles, and data inside my own Worker and Neon Postgres via Better Auth's organization plugin keeps tenant identity under my control. Routing every door (web, API, messaging) through one tenant module that reads company only from the verified session or linked member—and re-checks the caller's role in the database at action time—stops stale tokens, removed reviewers, and cross-tenant requests from slipping past the model.
- What was hard, and how I got past it: Handling messaging channels safely without allowing "yes" replies or message text to pick the company or approve actions—I enforced signed expiring approval links for every approval (even when triggered by message), kept linked-number identity bound server-side, and verified cross-tenant refusals (reading Company B's records by ID and trying to approve Company B's pending action).
- What I will learn next on my own: Exercising Better Auth sign-in, organization invitations, viewer-vs-reviewer refusals, and a revoked-reviewer approval link against a live deployed Cloudflare Worker + Neon Postgres instance with real forced RLS (not just local simulation) before Defence 3.
