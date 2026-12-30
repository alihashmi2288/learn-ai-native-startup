# PCSF-F Exam Blueprint — ScopeBrim Evidence Map (`exam/blueprint.md`)

> All **44 PCSF-F v1.3 objectives** (`125` total questions: `105` in Domains 1–8 Part I + `20` in Domain 9 Part II).
> **Leave `My rating` blank for YOU to fill** (`confident` | `shaky` | `not practised`) after opening each linked file yourself.

| Obj | Objective | Domain (Q count) | Steps | Evidence in ScopeBrim Fork | My rating |
| --- | --- | --- | --- | --- | --- |
| **1.1** | Working with an AI Teammate Under Human Control | D1 (7) | 1, 3, 4 | `venture/product/CLAUDE.md`, `step-01-your-founder-workspace/NOTES.md` | |
| **1.2** | Directing Code You Did Not Write | D1 (7) | 3, 16–24 | `venture/product/spec.md`, `venture/product/test/contract/dsor-contract.test.ts` | |
| **1.3** | Measuring and Costing an AI Worker | D1 (7) | 2, 6, 13 | `venture/toolkit/tiny-worker/prices.ts`, `venture/toolkit/cost-model/model.ts` | |
| **2.1** | Vertical, Beachhead and Business Model | D2 (12) | 7 | `venture/docs/vertical-decision.md` | |
| **2.2** | The Founding Pair and the Expert's Judgment | D2 (12) | 8 | `venture/docs/founders.md`, `venture/docs/review-contract.md` | |
| **2.3** | Problem Hypotheses and Markets | D2 (12) | 9, 10 | `venture/docs/problem.md`, `venture/docs/market.md` | |
| **2.4** | Customer Discovery and Prototypes | D2 (12) | 11, 12, 14 | `venture/docs/discovery/interview-guide.md`, `venture/evidence/discovery-tracker.csv` (`0/10` live interviews `[PENDING]`) | |
| **2.5** | Gate Decisions from Evidence | D2 (12) | 15 | `venture/docs/idea-gate.md` (`HOLD`) | |
| **3.1** | Market Entry with the PPP Strategy | D3 (7) | 7, 41, 45 | `venture/docs/channel.md`, `venture/docs/growth-and-platform-risk.md`, `venture/docs/moat.md` | |
| **3.2** | The Moat | D3 (7) | 45 | `venture/product/test/edge-cases/scoping-edge-cases.test.ts`, `venture/docs/integration-audit.md` | |
| **4.1** | The Universal AI Application | D4 (52) | 17, 21, 40, 51 | `venture/docs/universal-ai-application.md`, `venture/docs/three-questions.md` | |
| **4.2** | How AI Workers, Skills and MCP Work | D4 (52) | 2, 4, 21 | `venture/skills/scope-risk-triage/SKILL.md`, `venture/product/docs/mcp-tools.md` | |
| **4.3** | Foundation, Architecture and Scope on the Reference Stack | D4 (52) | 5, 16, 17, 28, 31 | `venture/docs/foundation-memo.md`, `venture/product/cloudflare.config.ts`, `venture/docs/scope.md` | |
| **4.4** | Durable Workers on Pi Durable and Durable Objects | D4 (52) | 16, 18 | `venture/product/src/durable-worker.ts`, `venture/product/test/durable-worker.test.ts` | |
| **4.5** | Business Processes on Workflows, Queues and Cron Triggers | D4 (52) | 19, 42 | `venture/product/src/workflow/proposal-workflow.ts`, `venture/product/test/handoff.test.ts` | |
| **4.6** | The Three Governed Records | D4 (52) | 8, 17–19, 32, 45 | `venture/ksor/knowledge/rules/`, `venture/product/src/ssor/case-file.ts`, `venture/product/src/dsor/` | |
| **4.7** | Multi-Tenant Data on Neon and Better Auth | D4 (52) | 5, 20, 30 | `venture/product/src/auth/tenant.ts`, `venture/product/src/privacy/deletion.ts`, `venture/product/test/cross-tenant/all-stores.test.ts` | |
| **4.8** | The Product as an MCP Connector | D4 (52) | 21 | `venture/product/src/mcp/server.ts`, `venture/product/test/mcp/mcp-server.test.ts` | |
| **4.9** | MCP Apps and Generative UI | D4 (52) | 22, 38 | `venture/product/src/screens/review-app.ts`, `venture/product/src/dashboard/generative-ui.ts` | |
| **4.10** | Long Work and Confirmations in the Chat | D4 (52) | 23 | `venture/product/src/mcp/long-work.ts`, `venture/product/test/long-work/long-work.test.ts` | |
| **4.11** | Search with pgvector, Skills over MCP and Distribution | D4 (52) | 32, 39, 40 | `venture/product/src/search/retrieval.ts`, `venture/product/src/mcp/skills-server.ts`, `venture/plugin/` | |
| **4.12** | Running Workers as a Platform with AI Gateway | D4 (52) | 29, 31 | `venture/product/src/platform/control-plane.ts`, `venture/product/src/privacy/filter.ts` | |
| **4.13** | Improving the Worker Safely | D4 (52) | 43, 44 | `venture/product/src/learning/self-improvement.ts`, `venture/product/src/learning/releases.ts` | |
| **4.14** | Production Readiness and Release Gates | D4 (52) | 28, 34, 35 | `venture/product/docs/debt-audit.md`, `venture/product/test/evals/connector-eval.test.ts`, `venture/product/docs/load-report.md` | |
| **5.1** | Security Review and Threats | D5 (8) | 24 | `venture/docs/security-review.md`, `venture/product/evals/redteam/promptfooconfig.yaml` | |
| **5.2** | Compliance and Enterprise Readiness | D5 (8) | 31, 33, 47 | `venture/docs/security/subprocessors.md`, `venture/product/src/auth/sso-and-sandbox.ts`, `venture/docs/enterprise/gap-analysis.md` | |
| **5.3** | Real People, Privacy and Honest Evidence | D5 (8) | 11, 12, 26, 31, 50 | `venture/docs/privacy-notice.md`, `venture/docs/story/memo.md`, `venture/docs/story/data-room.md` | |
| **6.1** | Measures Before Launch | D6 (6) | 25 | `venture/docs/metrics.md`, `venture/product/src/metrics/usage.ts` | |
| **6.2** | Pilots and the Product-Market Fit Verdict | D6 (6) | 26, 27 | `venture/docs/contract-of-success.md`, `venture/docs/pmf-verdict.md` (`HOLD`) | |
| **7.1** | Pricing per Result and Getting Paid | D7 (9) | 13, 37 | `venture/docs/first-price.md`, `venture/product/src/billing/metered-billing.ts` | |
| **7.2** | Unit Economics | D7 (9) | 36 | `venture/docs/unit-economics.md`, `venture/product/reports/contribution.ts` | |
| **7.3** | Channels and Go-to-Market | D7 (9) | 41, 48 | `venture/docs/gtm/segments.md`, `venture/product/reports/pipeline-report.ts` | |
| **7.4** | The Financial Model and the Company Story | D7 (9) | 49, 50, 51 | `venture/product/reports/financial-model.ts`, `venture/docs/finance/plan.md`, `venture/docs/story/memo.md` | |
| **8.1** | The Founder Bottleneck and Operations on Workers | D8 (4) | 42, 46 | `venture/docs/operations/bottleneck-map.md`, `venture/product/src/operations/internal-workers.ts` | |
| **9.1** | Reading the Always-On Market | D9 (20) | Part II: 0, 1, 17 | not yet practised (Part II repo) | |
| **9.2** | Keeping Commitments in the Business Record | D9 (20) | Part II: 1, 4, 9 | not yet practised (Part II repo) | |
| **9.3** | Standing Duties and Once-Per-Event Triggers | D9 (20) | Part II: 5, 6 | not yet practised (Part II repo) | |
| **9.4** | Interrupting Only When It Matters | D9 (20) | Part II: 7, 9 | not yet practised (Part II repo) | |
| **9.5** | The Inbox and Approval Bound to a Revision | D9 (20) | Part II: 8, 9, 11 | not yet practised (Part II repo) | |
| **9.6** | Surviving Hostile Input, Interruptions and Other Tenants | D9 (20) | Part II: 4, 12, 13 | not yet practised (Part II repo) | |
| **9.7** | Switching Providers Without Changing the Worker | D9 (20) | Part II: 3, 15, 19 | not yet practised (Part II repo) | |
| **9.8** | Choosing Models on Evidence | D9 (20) | Part II: 3, 16 | not yet practised (Part II repo) | |
| **9.9** | Benchmarking and Pricing Honestly | D9 (20) | Part II: 2, 17, 18, 19 | not yet practised (Part II repo) | |
| **9.10** | Giving the Worker Its Own Identity, Browser and Computer | D9 (20) | Part II: 10, 13, 14 | not yet practised (Part II repo) | |
