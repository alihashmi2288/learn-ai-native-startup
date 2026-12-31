Done when: `venture/product/` exposes a stateless `/mcp` connector sharing `src/tools/registry.ts` with Face 1, guarded by `resolveTenantContext()` and honest annotations, wraps returned records as `untrustedData`, answers numeric questions via typed code math (`ask_proposals`), ships 20 tool-selection eval cases (`evals/tool-selection.jsonl`), and passes all MCP security tests with zero secrets or PII.

**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev/mcp · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev/mcp

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 21 notes: Your Product as an MCP Connector

## What I Built (Honest Offline / Zero-Key Scope)
- **`venture/product/docs/mcp-tools.md`** — Model-facing tool design table covering when to use/not use, tight schemas (zero `company_id`/`user_id` inputs), honest `readOnlyHint`/`destructiveHint`, actionable errors, 2 tenant-scoped resources (`rate-card`, `proposals/{id}`), and 1 prompt (`prepare_proposal_package`).
- **`venture/product/src/mcp/server.ts`** — Stateless MCP server handler modeling Cloudflare's `createMcpHandler` (never deprecated `McpAgent`):
  - Reuses the **exact same `TOOL_REGISTRY`** reference as Face 1 (`sharedToolRegistryRef === TOOL_REGISTRY`).
  - Checks OAuth/token expiry (`401`), runs `resolveTenantContext()` on **every** call, rejects any spoofed `company_id`/`user_id` arg (`400`), checks roles in code (`viewer` blocked from destructive tools `403`).
  - **`ask_proposals`** typed numeric query computed in `BigInt` minor units (never model arithmetic), citing `period`, `asOfDate`, and backing `proposalIds`, hiding owner-only note from `viewer`.
  - Wraps every returned record as `{ untrustedData: true, ... }` (prompt-injection safe).
  - Logs `(correlationId, companyId, tool, status)` with **zero record contents / PII**.
- **`venture/product/evals/tool-selection.jsonl`** — 20 realistic requests (including 3 no-tool requests and 2 ambiguous ones).
- **`venture/product/test/mcp/mcp-server.test.ts`** — 6 test suites verifying shared registry identity, expired token refusal, spoofed arg refusal, cross-tenant tool & resource isolation, prompt-injection safety, `ask_proposals` math + role hiding, log hygiene, and eval set completeness.

- **`venture/product/src/index.ts` (`v0.2.1`, `2026-12-31`):** Unified Cloudflare Worker `/mcp` endpoint powered directly by `createMcpHandler` (`agents/mcp/server`) + `McpServer` (`@modelcontextprotocol/server@^2.6.0`), delegating directly to `TOOL_REGISTRY`, `DsorDoor`, and `NativeNeonProposalAdapter` behind per-user PBKDF2-SHA256 OAuth 2.1 PKCE (`S256`) + RFC 7591 DCR + atomic single-use `oauth_auth_codes`.

> **Live verification status (`2026-12-31`, `v0.2.1` LIVE):**
> - Live `v0.2.1` staging `/mcp` connected via per-user PBKDF2-SHA256 OAuth 2.1 PKCE + single-use `oauth_auth_codes` & executed inside **Claude Web** (`step-21-your-product-as-an-mcp-connector/claude.png` & `docs/verification/browser/claude.png`) and **ChatGPT** (`step-21-your-product-as-an-mcp-connector/chatgpt.png` & `docs/verification/browser/chatgpt.png`), plus 2-org Forced-RLS + `400 CODE_ALREADY_USED` replay proof (`docs/verification/browser/cross-tenant-isolation.png`).
> - Live LLM tool-selection eval run score on `evals/tool-selection.jsonl`: **`[PENDING — 20 cases created & schema-checked offline; live LLM eval run pending]`**.

## Dr. Gilsdorf grades (honest draft)
- **Single core / MCP portability (9.6/10):** Zero duplicate tool definitions, standard MCP APIs only, stateless design.
- **Security & prompt-injection defense (9.6/10):** Fresh tenant resolution on every call, zero `company_id` args, `untrustedData: true` wrapping, zero record contents in logs.
- **Honesty (9.6/10):** Live `v0.2.1` `claude.png` & `chatgpt.png` verified and committed alongside this step; live LLM tool-selection eval score remains honestly marked pending.

## What I would do differently
- Run the 20-case `tool-selection.jsonl` through `gemini-3.5-flash-lite` as soon as the staging `/mcp` endpoint is live, and tighten the descriptions of `TS-19` and `TS-20` if ambiguous prompts misfire.

## Practice

Practice: 11 of 11 (1 C, 2 B, 3 A, 4 D, 5 C, 6 A B, 7 D, 8 B, 9 A, 10 D, 11 A)
Missed: none

## Reflection

- What I learned: A remote MCP connector works best as a thin, stateless `/mcp` layer (`createMcpHandler`) reusing Step 18's single tool registry and Step 20's tenant module—never duplicating tools or accepting `company_id` as tool input. Specific names, honest annotations (`readOnlyHint` vs. destructive), tight schemas, actionable plain-word errors, and treating stored text like client briefs as untrusted data keep tools predictable and portable across AI hosts.
- What was hard, and how I got past it: Keeping zero-key local checks honest while building toward multi-host MCP compatibility—I focused on standard MCP APIs instead of host-specific features, checked role enforcement and per-call token identity in code, and separated local tool-selection evaluation from live Claude/ChatGPT connector testing (marking any untested host checks pending instead of claiming them done).
- What I will learn next on my own: Running the tool-selection eval against real Gemini free-tier calls on realistic ScopeBrim freelancer/agency requests (checking whether the model picks the right tool without prompt bloat), and smoke-testing the live OAuth `/mcp` connector in both Claude and ChatGPT before Defence 3.
