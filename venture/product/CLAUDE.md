# ScopeBrim Product (`venture/product/`) — Architecture & Rules

> Read this file first in every session. Keep it under 120 lines; put detail in linked docs.
> Links: [docs/architecture.md](./docs/architecture.md) · [spec.md](./spec.md) · [../docs/scope.md](../docs/scope.md) · [../docs/data-permission.md](../docs/data-permission.md) · [docs/sessions/template.md](./docs/sessions/template.md)

## First Complete Slice
**One Client Brief → Approved Technical Proposal Package** (end to end): raw brief in → risk triage (`scope-risk-triage` + KSoR rules) → deterministic quote (`calculateScopeQuote`) → milestone table, single currency (`USD`/`AED`/`PKR`), explicit exclusions → human approval (signed link or MCP App card) → immutable snapshot + ready-to-send message. Two conversations sit on top: **telling** it a brief/revision note and **asking** it about past quotes/exclusions.

## One Core, Two Faces
- **Shared Core (we own):** tenant module, Neon Postgres (forced RLS), one Workflow per proposal run, role contract, replay-safe side effects, deterministic pricing, and the **three governed records** below.
- **Face 1 — Standalone AI Worker (Step 18+):** `ScopeBrimWorkerDO` (one Durable Object per conversation) + Cloudflare Workflows/Queues + signed approval link + lightweight web dashboard.
- **Face 2 — MCP Connector & Apps (Steps 21, 38+):** same Worker exposes MCP tools, resources, and interactive proposal card inside Claude/ChatGPT; calls the exact same core and never duplicates a rule.

## Three Governed Records
- **KSoR (`venture/ksor/` — knows):** only source of expert scoping rules (23 rules, currently `status: draft` — **never** treat drafts as approved for customer reliance).
- **SSoR (Neon — tracks):** one append-only case file per proposal (`proposal_cases` + events with origin/source on every claim and decision recorded before acting).
- **DSoR (`src/dsor/` — acts):** single governed port for customer proposal/quote/client records. Every call runs: `identity → authority → rules → approval → evidence`. Slice adapter: **Neon Postgres**. Later adapters: PandaDoc, HubSpot, Notion, Linear.

## Key Architecture Decisions (One-Line Reasons)
- **One DO per conversation (`ScopeBrimWorkerDO`):** isolates live chat/proposal state and avoids cross-conversation races.
- **One Workflow per business process:** keeps multi-step brief→proposal→approval runs resumable across crashes/sleeps.
- **Neon Postgres with `FORCE ROW LEVEL SECURITY`:** blocks cross-tenant leaks even if an app-layer `WHERE` clause is missed.
- **Company ID from verified auth only:** stops prompt injection, tool inputs, or spoofed headers from switching tenants.
- **`api.memo()` before every outside call:** prevents duplicate proposal sends, invoices, or external writes on replay.
- **All money math in pure TypeScript (`calculateScopeQuote`):** eliminates LLM arithmetic hallucinations on totals/taxes.
- **No tool talks to DB/vendor APIs directly:** all customer record reads/writes go through `src/dsor/` port + adapter.
- **Model routing (`gemini-3.5-flash-lite` baseline):** stays inside `$0–$20/mo` cap while leaving model swaps eval-gated.

## Dependencies to Avoid (And Why)
- **Heavy ORM magic that bypasses RLS transaction scoping:** obscures `set_config('app.company_id', ..., true)`.
- **Unpinned floating `@latest` agent/Pi releases:** one-way SQLite DO migrations and silent behavior drift.
- **Direct vendor SDKs inside tool handlers:** couples tools to one vendor and breaks the DSoR port contract.
- **Built-in e-signature / billing suites inside MVP:** duplicates PandaDoc/Stripe before the core slice is validated.

## Trade-Offs Accepted
- Slightly more boilerplate per tool (DSoR port + `api.memo()` + tenant wrapper) in exchange for replay safety and zero tenant leaks.
- Keeping KSoR rules blocked as `draft` slows live customer rollout until a human expert signs off, protecting credibility.
- Manual copy-paste of approved proposal text (no built-in e-sign/email blast in slice) keeps MVP shippable solo.

## Pinned Target Versions (Checked Dec 2026 — Do Not Bump Blindly)
> `package.json` installs `typescript@7.1.2`, `vitest@5.1.2`, `@types/node`, `zod@4.6.7`, `@modelcontextprotocol/server@^2.6.0`, `agents@^0.39.0`, `@modelcontextprotocol/ext-apps@^2.2.0`, `better-auth@^1.7.32`, and `pg@^8.23.1` (zero `npm audit` vulnerabilities). Offline tests run with zero secrets; live Neon RLS test activates automatically when `DATABASE_URL` is configured.

- Node.js `24.x` (TS strict mode) · `agents` `0.39.x` · `@modelcontextprotocol/server` `2.6.x` · `@modelcontextprotocol/ext-apps` `2.2.x`
- `@earendil-works/pi-durable` `1.8.x` (one-way SQLite DO migration) · `@earendil-works/pi-ai` `1.8.x` · `cf` `1.0.x` (`storage: "sqlite"`)

## Commands
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm test` — offline Vitest suite (zero keys, zero network)

## Never List
- Never let the model, tool args, headers, or documents set `company_id`.
- Never put a business/scoping rule only in one face or outside `venture/ksor/`.
- Never let memory/chat history decide prices, exclusions, or approvals.
- Never blindly retry an external side effect returning `OUTCOME_UNKNOWN`.
- Never read/write secrets, `.dev.vars`, or real customer PII into Git.
- Never run `git commit`, `git tag`, or `git push` autonomously (human reviews diff first).
- Never deploy paid cloud resources outside the `$0–$20/month` cap without explicit approval.
- Never use `as never` or unsafe type casts on auth, webhook, or security return values (added Step 28, `D-07`).
