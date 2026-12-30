# Three Questions, One Academy — ScopeBrim (`venture/docs/three-questions.md`)

> Demo Day opens with these three answers — every claim linked directly to repo evidence.

## 1. What We Built: A Universal AI Application
- **ScopeBrim** turns a raw client project brief into a deterministic, single-currency (`USD`, `AED`, `PKR`) technical proposal package with explicit exclusions, risk triage, approved-rule citations, and signed human approval — usable **inside Claude and ChatGPT** (MCP connector, screens, plugin, skills) **and standalone** (AI Worker + signed links + API/webhooks), on **one core we own**.
- **Full 5-test status (honest offline vs. live):** [universal-ai-application.md](universal-ai-application.md)
- **First Reference Worker & honest limits:** [reference-worker.md](finance/reference-worker.md)

## 2. How We Built It: Durable Workers, MCP Apps & Three Governed Records
- **Durable AI Workers (`Face 1`):** Open Stack (`ScopeBrimWorkerDO` + Workflows `ProposalLifecycle` + `WorkerCoordinatorDO` stop switch + `WorkerControlPlane`), plus internal ops workers inside `org-scopebrim-internal` ([foundation-memo.md](foundation-memo.md), [handoff.test.ts](../product/test/handoff.test.ts), [internal-workers.test.ts](../product/test/operations/internal-workers.test.ts)).
- **MCP Apps & Doors (`Face 2`):** Stateless `/mcp` sharing `TOOL_REGISTRY`, `ui://scopebrim/proposal-review.html` (+ full text fallback), generative dashboard (5 approved parts), Skills over MCP (`private, no-store`), `v0.1.0` plugin ([mcp-server.test.ts](../product/test/mcp/mcp-server.test.ts), [mcp-app-screen.test.ts](../product/test/screens/mcp-app-screen.test.ts), [skills-over-mcp.test.ts](../product/test/mcp/skills-over-mcp.test.ts)).
- **Three Governed Records:**
  - **`KSoR` (knows):** 20 versioned scoping rules (`status: draft` pending external estimator sign-off), approved-only `pgvector` hybrid search w/ cite-or-abstain (`0.24`) ([retrieval.test.ts](../product/test/search/retrieval.test.ts)).
  - **`SSoR` (tracks):** Append-only `case_records` w/ trust origins & superseding corrections ([handoff.test.ts](../product/test/handoff.test.ts)).
  - **`DSoR` (acts):** Shared port (`fake` + `native-neon` + external OAuth adapter), exact integer minor-unit money, idempotency, `OUTCOME_UNKNOWN`, and **tenant keys mapped across 17 stores with `FORCE ROW LEVEL SECURITY` live on 5 Neon PostgreSQL tables** (`proposals`, `dsor_audit`, `case_records`, `usage_events`, `passages`) ([dsor-contract.test.ts](../product/test/contract/dsor-contract.test.ts), [all-stores.test.ts](../product/test/cross-tenant/all-stores.test.ts), [neon-live-rls.test.ts](../product/test/db/neon-live-rls.test.ts)).
- **Test & live deploy status (`2026-12-30`):** **`129/129` passing locally across `34` test files** (including live Neon PG17 `NOBYPASSRLS` + 1,024-dim `pgvector` forced RLS; GitHub CI runs `128 passed, 1 skipped` without `DATABASE_URL`), `0` TypeScript 7.1.2 errors, `npm audit 0` vulnerabilities, `0` secrets/PII leaks, plus live staging (`scopebrim-staging.hashmi-ali2288.workers.dev`) and production (`scopebrim-prod.hashmi-ali2288.workers.dev`) Cloudflare Workers running live Neon `SELECT 1`, live forced-RLS `/api/v1/proposals`, live JSON-RPC `/mcp` tools, and `x-correlation-id` tracing.

## 3. How We Entered Our Market: PPP Strategy (Native-First + MCP Piggyback)
- **Entry route:** Native-first records under our own accounts + MCP/plugin doors across Claude & ChatGPT **plus Direct URL Install** so no single directory can block or price us out ([vertical-decision.md](vertical-decision.md), [distribution.md](distribution.md)).
- **Channel #1 & numbers (honest):** Targeted 1:1 outreach to `2–10` person digital agencies (`agency_2_10` active first; `solo_web_dev` queued; `midsize_agency_15_40` deferred). **`0` sends, `0` replies, `CAC = INSUFFICIENT_DATA`** today ([channel.md](channel.md), [funnel.md](funnel.md), [pipeline-report.md](gtm/pipeline-report.md)).
- **Pivot decision today:** All 4 PPP pivot triggers stand unreached / pending (`n = 0`). Staying **native-first + MCP piggyback** — will **not** pivot off Direct URL Install ([moat.md](moat.md)).
