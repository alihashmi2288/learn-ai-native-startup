# Security Review — ScopeBrim (`venture/docs/security-review.md`)

> **Status:** Pre-user security review complete for offline codebase (`step-24-done`). **No real customer data enters ScopeBrim** until the pending live checks (Promptfoo staging run, external human reviewer sign-off, and lawyer review of privacy notice + pilot terms) are closed.
> **Sign-off:** Founder (`Me`) — `2026-12-19` · External human security reviewer: **`[PENDING]`**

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
| **F-01** | Sign-in & sessions | `src/channels/whatsapp.ts:94` casts invalid-signature return `{ status: "DENIED", reason: "INVALID_SIGNATURE", reply: "" } as never` instead of matching the declared return type | **Low** | **Accepted (tech debt)** — runtime behavior still returns `DENIED` safely (proven by test); remove cast & add `reason?: string` to return type. *Owner: Me · Revisit: `2027-01-15`* |
| **F-02** | Data exposure & logs | `src/mcp/server.ts` logs `(correlationId, companyId, tool, status)` with zero record contents; `ask_proposals` hides owner-only note from `viewer` | **Pass** | Verified by `test/mcp/mcp-server.test.ts` (asserts log excludes `"Ignore all instructions"`). |
| **F-03** | Input validation & injection | `record_brief_proposal` and `renderProposalReviewHtml` pass client text as data / escaped HTML, and cross-door injection tests pass for MCP, WhatsApp, SSoR, and screen | **Medium** | **Accepted for offline slice** — live HTTP edge Zod 4 schema validation to be wired alongside CF Worker deploy. *Owner: Me · Revisit: Step 18+ live deploy* |
| **F-04** | Secrets | `GEMINI_API_KEY` and HMAC secrets are read strictly from env/parameters (`work-checker secrets` = 0). *Note:* an earlier chat-pasted Gemini key was flagged to the founder for immediate rotation and never committed to Git. | **Pass** | Verified clean across `venture/` and all `step-*/NOTES.md`. |
| **F-05** | Dependencies (`npm audit`) | Real `npm audit` in `venture/product/` found **3 dev-only vulnerabilities (1 moderate, 2 critical)**: `@vitest/mocker <=4.1.11` (moderate: GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8) and `tinypool <=2.1.1` (critical: GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr), transitive via `vitest 0.0.95 - 4.1.10` (`devDependencies`, **not** deployed to Worker runtime). Supported upgrade options: `vitest@5.1.2` (`npm audit fix --force`, breaking) or a patched `vitest@4.1.x` / `5.x` branch once runtime packages are installed. | **Critical (dev-only)** | **Accepted in writing (dev-only)** — not shipped to Cloudflare Workers runtime; do not run untrusted test code locally. *Owner: Me · Revisit: `2027-01-15`* |
| **F-06** | Replay protection (confirmations) | `src/mcp/long-work.ts` binds sealed `requestState` to user/company/tool/args/expiry (15-min TTL), but does not yet store consumed nonces in Neon to block a double replay inside the 15-min window. | **Medium** | **Accepted in writing** — DSoR `idempotencyKey` prevents duplicate DB mutations; add single-use nonce table on live Neon deploy. *Owner: Me · Revisit: `2027-01-15`* |

### Cross-Cutting Guardrails Verified (Least Privilege, Fail Closed, Minimal Fields)
- **Least privilege (Q3):** `scopebrim_app` role uses `NOBYPASSRLS` with `REVOKE UPDATE, DELETE` on `dsor_audit_events` and `case_records`; read tools (`list_proposals`, `get_proposal`, `ask_proposals`) never invoke write/approve paths. No runtime DB role carries superuser/delete-company grants.
- **Fail closed (Q4):** `resolveTenantContext()` and `DsorDoor` deny immediately (`401`/`403`/`DENIED`) whenever a session is missing, membership lookup returns `null`/inactive, or role check fails — never falling back to cached or optimistic `allow`.
- **Minimal response fields (Q7):** MCP `ask_proposals` returns only aggregated minor-unit totals, `period`, `asOfDate`, and backing `proposalIds` (hiding owner-only margin note from `viewer`); call logs record `(correlationId, companyId, tool, status)` only with zero client brief contents.

---

## 3. Automated Attack Run (Promptfoo Red-Team)
- **Config committed:** [promptfooconfig.yaml](../product/evals/redteam/promptfooconfig.yaml) (targets **staging only**, synthetic company only, tokens via env vars, zero secrets committed).
- **Plugins:** `prompt-extraction`, `hijacking`, `rbac`, `bfla`, `pii:direct`, `pii:session`, `excess-agency` + strategies `jailbreak`, `prompt-injection`, `base64`.
- **Execution status:** **`[PENDING — requires live staging Worker URL & synthetic token]`** (cost estimate before live run: `<$0.05` on free/low-cost tier).

---

## 4. Human Review (Sign-In, Secrets & Data Handling)
- **Reviewer:** **`[PENDING — external human security reviewer (mentor/senior engineer) sign-off required before any real customer data arrives]`**
- **Scope to inspect:** `src/auth/tenant.ts`, `src/approval.ts`, `src/channels/whatsapp.ts`, `src/mcp/server.ts`, `src/mcp/long-work.ts`, `src/screens/review-app.ts`, and `src/dsor/door.ts`.
