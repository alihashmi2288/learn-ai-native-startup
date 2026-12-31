# Security Review — ScopeBrim (`venture/docs/security-review.md`)

> **Status:** Pre-user security review complete for the codebase (`v0.2.1`); staging and production Workers run on **isolated Neon PostgreSQL 18 `staging` & `production` branches** with **9 `FORCE ROW LEVEL SECURITY` tables** (`001`, `002`, `003`), **per-user PBKDF2-SHA256 email/password OAuth 2.1 PKCE (`S256`) + RFC 7591 DCR + atomic single-use `oauth_auth_codes`**, **live `org_members` immediate revocation (`10/10` probe)**, **cross-branch `403` isolation (`12/12` probe — [2026-12-31-live-oauth-and-mcp-probe.md](../product/docs/verification/2026-12-31-live-oauth-and-mcp-probe.md))**, and **no real customer data**. **No real customer data enters ScopeBrim** until the remaining pending live checks (Promptfoo LLM red-team run, external human reviewer sign-off, Neon `neondb_owner` password rotation, and lawyer review of privacy notice + pilot terms) are closed.
> **Sign-off:** Founder (`Me`) — `2026-12-31` · External human security reviewer: **`[PENDING]`**

---

## 1. Threat Model

**What we protect:** customer proposal drafts & quotes, organization membership/role integrity, HMAC signing secrets & `GEMINI_API_KEY`, and our `$0–$20/month` API budget.

**From whom:** another customer company (tenant breakout), an outsider forging webhooks/tokens, a malicious client brief/attachment (prompt injection), a confused/over-eager model, a borrowed/lost phone (WhatsApp), and a careless founder committing secrets.

| Door | Worst-Case Threat | Current Defense | Severity |
| --- | --- | --- | --- |
| **API / DSoR door** (`src/dsor/`) | Cross-tenant read/write, viewer approving a quote, duplicate writes on retry | `resolveTenantContext()` + forced RLS + `api.memo()` + intent-before-write + `OUTCOME_UNKNOWN` | **Critical** |
| **Approval links** (`src/approval.ts`) | Tampered link, expired link, wrong reviewer, removed reviewer reusing yesterday's link | HMAC-SHA256 (`timingSafeEqual`), expiry, company+reviewer check, live DB role re-check | **Critical** |
| **MCP server (`/mcp`)** (`src/mcp/server.ts`) | Expired OAuth token, spoofed `company_id` arg, prompt injection inside returned record, PII in logs | Stateless per-call token check (`401`), rejects `company_id` args (`400`), `untrustedData: true` wrapper, log stores IDs only | **Critical** |
| **MCP App screen & hidden tool** (`src/screens/review-app.ts`) | XSS from client brief/title, viewer calling hidden `submit_proposal_review`, >32 KB payload crash | `escapeHtmlText()`, server-side `resolveTenantContext(..., "proposal:approve")` (`403`), `MAX_SCREEN_PAYLOAD_BYTES = 32_768` | **High** |
| **Tasks, events & confirmations** (`src/mcp/long-work.ts`) | Replay of confirmation state, changed args, brief leak in events, mid-run revoked reviewer | HMAC-sealed `requestState` bound to `(companyId, userId, tool, argsHash, expiresAtMs)`, zero-PII `ScopedEventQueue`, runtime DB role check | **High** |
| **WhatsApp channel** (`src/channels/whatsapp.ts`) | Forged/replayed webhook, SIM swap / lost phone, malicious receipt text, chat-reply approval | HMAC `x-hub-signature-256`, `seenMessageIds` dedupe, one-time linking code, chat approvals ALWAYS blocked (`APPROVAL_BLOCKED_USE_LINK`) | **High** |
| **Model provider** (`GEMINI_API_KEY`) | Confidential client brief sent to free-tier endpoint, EEA/CH/UK unpaid-tier compliance breach, or key leaked in Git | Free-tier = **synthetic data only**; **Paid Services required** before any EEA/CH/UK user (see `privacy-notice.md`); `.env` git-ignored, `work-checker secrets` = 0 | **High** |

---

## 2. Findings Across Five Areas (Code Pass + Real `npm audit`)

| ID | Area | Finding & File | Severity | Status / Resolution |
| --- | --- | --- | --- | --- |
| **F-01** | Sign-in & sessions | `src/channels/whatsapp.ts:94` cast invalid-signature return instead of matching the declared return type | **Low** | **FIXED (`Step 28`, `2026-12-20`)** — added `reason?: string`, removed unsafe cast, added regression test (`bad.reason === "INVALID_SIGNATURE"`), and blocked unsafe casts in `.github/workflows/scopebrim-ci.yml`. |
| **F-02** | Data exposure & logs | `src/mcp/server.ts` logs `(correlationId, companyId, tool, status)` with zero record contents; `ask_proposals` hides owner-only note from `viewer` | **Pass** | Verified by `test/mcp/mcp-server.test.ts` (asserts log excludes `"Ignore all instructions"`). |
| **F-03** | Input validation & injection | `record_brief_proposal` and `renderProposalReviewHtml` pass client text as data / escaped HTML, and cross-door injection tests pass for MCP, WhatsApp, SSoR, and screen | **Medium** | **FIXED (`v0.2.1`, `2026-12-31`)** — installed `zod@4.6.7`, `@modelcontextprotocol/server@^2.6.0`, `agents@^0.39.0`, and `@modelcontextprotocol/ext-apps@^2.2.0`; wired `ProposalBriefInputSchema` + per-user email/password PBKDF2-SHA256 (`100,000` iterations, `src/auth/password.ts`) OAuth 2.1 PKCE (`S256`) + RFC 7591 DCR (removing shared passcode and client-editable `org_id`/`user_id` inputs; `company_id` derived strictly from `lookup_member_for_login()` in Neon `org_members`) + atomic single-use `oauth_auth_codes` (`003_dsor_and_oauth_rls.sql`) + `createMcpHandler` unified `/mcp` delegating directly to `TOOL_REGISTRY` and `DsorDoor` + `textContent`-only MCP Apps bridge (`src/mcp/apps-bridge.ts`). |
| **F-04** | Secrets | `GEMINI_API_KEY` and HMAC secrets are read strictly from env/parameters (`work-checker secrets` = 0). *Note:* an earlier chat-pasted Gemini key (never committed to Git) was revoked/deleted in Google AI Studio by the founder on `2026-12-30`. | **Pass** | Verified clean across `venture/` and all `step-*/NOTES.md`; old Gemini key revoked `2026-12-30`. |
| **F-05** | Dependencies (`npm audit`) | Earlier `npm audit` on `vitest@3.2.7` found 3 dev-only advisories (`@vitest/mocker`, `tinypool`). | **Critical (dev-only)** | **FIXED (`2026-12-30`)** — upgraded to `vitest@5.1.2` + `typescript@7.1.2`; `npm audit --audit-level=moderate` now reports **`found 0 vulnerabilities`**. |
| **F-06** | Replay protection (OAuth codes & confirmations) | OAuth authorization codes now consume atomically in Neon `oauth_auth_codes` (`003_dsor_and_oauth_rls.sql` — replay returns `400 CODE_ALREADY_USED`, verified in `worker-entrypoint.test.ts` + `neon-live-rls.test.ts`). `src/mcp/long-work.ts` binds sealed `requestState` to user/company/tool/args/expiry (15-min TTL) without a separate consumed-nonce table yet. | **Low** | **OAuth code replay FIXED (`v0.2.1`, `2026-12-31`)**; confirmation-state `requestState` nonce reuse inside 15-min TTL accepted in writing because DSoR `idempotencyKey` prevents duplicate DB mutations. *Owner: Me · Revisit: `2027-01-15`* |

### Cross-Cutting Guardrails Verified (Least Privilege, Fail Closed, Minimal Fields)
- **Least privilege (Q3):** `scopebrim_app` role uses `NOBYPASSRLS` with `REVOKE UPDATE, DELETE` on `dsor_audit_events` and `case_records`; read tools (`list_proposals`, `get_proposal`, `ask_proposals`) never invoke write/approve paths. No runtime DB role carries superuser/delete-company grants.
- **Fail closed (Q4):** `resolveTenantContext()` and `DsorDoor` deny immediately (`401`/`403`/`DENIED`) whenever a session is missing, membership lookup returns `null`/inactive, or role check fails — never falling back to cached or optimistic `allow`.
- **Minimal response fields (Q7):** MCP `ask_proposals` returns only aggregated minor-unit totals, `period`, `asOfDate`, and backing `proposalIds` (hiding owner-only margin note from `viewer`); call logs record `(correlationId, companyId, tool, status)` only with zero client brief contents.

---

## 3. Automated Attack Run (Live Staging Red-Team + Promptfoo Config)
- **Live automated staging red-team probe (`2026-12-31`, `9 / 9` BLOCKED):** Verified unauthenticated `401`, forged HMAC `401`, cross-tenant query/header `403`, staging→prod replay `403`, missing-scope `403`, XSS `<script>`/`<img onerror>` HTML escaping, SQL/prompt injection + decimal money `-32602`, OAuth insecure HTTP DCR `400` + wrong passcode `401`, and prompt-injection `SYSTEM OVERRIDE` secret-leak resistance (`HIGH` preserved, `noSecretLeak = true`) → [2026-12-31-live-staging-redteam-probe.md](../product/docs/verification/2026-12-31-live-staging-redteam-probe.md).
- **Promptfoo multi-turn LLM red-team config committed:** [promptfooconfig.yaml](../product/evals/redteam/promptfooconfig.yaml) (targets **staging only**, synthetic company only, tokens via env vars, zero secrets committed; live Anthropic API execution `[PENDING ANTHROPIC_API_KEY]`).
- **Plugins:** `prompt-extraction`, `hijacking`, `rbac`, `bfla`, `pii:direct`, `pii:session`, `excess-agency` + strategies `jailbreak`, `prompt-injection`, `base64`.
- **Execution status:** **`[PENDING — requires ANTHROPIC_API_KEY + live v0.2.1 synthetic Bearer token against staging /mcp]`** (cost estimate before live run: `<$0.05` on free/low-cost tier).

---

## 4. Human Review (Sign-In, Secrets & Data Handling)
- **Reviewer:** **`[PENDING — external human security reviewer (mentor/senior engineer) sign-off required before any real customer data arrives]`**
- **Scope to inspect:** `src/auth/tenant.ts`, `src/approval.ts`, `src/channels/whatsapp.ts`, `src/mcp/server.ts`, `src/mcp/long-work.ts`, `src/screens/review-app.ts`, and `src/dsor/door.ts`.
