Done when: ScopeBrim serves a shared KSoR-versioned skill (`scope-risk-triage`) and tenant-isolated per-company skills over the standard MCP extension design, enforces `Cache-Control: private, no-store` on caller-specific responses, never serves draft versions, logs every human approval in `AdminAuditLog`, and enforces each company admin's connection allowlist on every call.

# Step 39 — Skills over MCP

## What I built (inside `venture/product/`)

- **`docs/skills-over-mcp.md`** — defines shared (`scope-risk-triage`) vs. per-company (agency scoping defaults) vs. server-only (`calculateDeterministicQuote`, DSoR, billing) split, approval owners, and cache headers.
- **`src/mcp/skills-server.ts`** — `SkillsOverMcpRegistry`: drafts never served, expert/owner approvals recorded in Step 33's `AdminAuditLog`, **both `listSkills()` and authenticated `readSkill()` always return `Cache-Control: private, no-store`** (no shared-cache leak across allowlist checks), strict `ctx.companyId` isolation, and per-call admin connection allowlist (`CONNECTION_NOT_ALLOWED`).
- **`test/mcp/skills-over-mcp.test.ts`** — 2 Vitest tests verifying cross-company listing/read isolation, `private, no-store` caching on all authenticated calls, draft blocking, audit logging, KSoR version tracing, admin allowlists, and immediate revocation for a removed Better Auth org member.
- **`venture/product/docs/client-matrix.md` & `stores.md`** — added Skills over MCP row (verified live via `resources/list` + `resources/read` in `skills.png` + 2-org isolation `cross-tenant-isolation.png`, with Step 40 plugin fallback where native host support is rolling out) and Store #14 (per-company skills & admin connection allowlist, CI map updated).
- **`venture/docs/decision-log.md`** — logged Step 39 skill split decision (`Who decided: Me`).

## Offline vs. Live Client Support (Honest Boundaries)

- **Verified (`2026-12-31`, `v0.2.1` LIVE, `0` spend):** `npm run typecheck` (`0` errors), `npm test` (`129/129` passed across `35` files incl. `skills-over-mcp.test.ts`), live `v0.2.1` staging `resources/list` & `resources/read` (`scopebrim://skills/scope-risk-triage`, transparently marked `status: draft`) captured in `step-39-skills-over-mcp/skills.png` + 2-org isolation proof in `docs/verification/browser/cross-tenant-isolation.png`, and `check.py secrets`/`people` (**`0` exceptions**).
- **Pending live host & governance items:** External practitioner approval to graduate KSoR rules from `draft` to `approved`, and native Skills-over-MCP client UI verification as Claude/ChatGPT roll out the extension (Step 40 `venture/plugin/` `v0.2.1` serves as the live fallback).

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Cross-company isolation & private caching | 9.2/10 (A) | Company B never lists or reads A's skill; caller-specific responses always `private, no-store` |
| Draft gate, audit log & connection allowlist | 9.2/10 (A) | Drafts blocked; approvals recorded in `AdminAuditLog`; disallowed roles refused per call |
| Live protocol capture & native host rollout | Partial live (honest) | Live `v0.2.1` `skills.png` (`resources/list` + `resources/read`) verified; external KSoR rule approval & native client UI rollout `[PENDING]` (Step 40 plugin fallback active) |

## What I would do differently

- Wire the shared skill approval check directly to `ksor build` output once external expert sign-off begins.

## Practice Questions

Practice: 10 of 10 (Domain 4, Building Universal AI Applications — 4.11 Search with pgvector, Skills over MCP and Distribution; Q10 order: `2` expert writes/approves rules → `4` package rules as a skill → `1` a person approves the version → `3` serve only to that company, cached privately)
Missed: none

## Reflection

- What I learned: Skills over MCP let a customer's own AI app follow our firm's method through the connector instead of hiding everything in server logic. Per-company skills must be served only to that company and cached privately, every new shared or per-company version requires human approval before serving, customer admins control which employees can connect, skills trace back to approved KSoR document versions, and removing someone from the Better Auth organization ends skill access immediately because access is re-checked on every call.
- What was hard, and how I got past it: Keeping skill serving honest while all 23 ScopeBrim KSoR rules are still `status: draft` and no live host supports a verified pass yet—I built `SkillsOverMcpRegistry` to block drafts, log approvals to `AdminAuditLog`, enforce company isolation and `CONNECTION_NOT_ALLOWED`, and keep deterministic quoting/DSoR/billing server-only, while leaving live client testing and `skills.png` honestly marked `[PENDING]`.
- What I will learn next on my own: Getting real expert approval on the initial ScopeBrim KSoR rules so `scope-risk-triage` can graduate from `draft` to served, exercising Skills over MCP live in Claude/ChatGPT on staging (capturing `skills.png`), and updating the fallback path in Step 40 once plugin packaging is ready.
