# Data Stores & Tenant Keys — ScopeBrim (`venture/product/docs/stores.md`)

| # | Store | What It Holds | Tenant Key | Deletion Method |
| --- | --- | --- | --- | --- |
| 1 | **Neon Postgres (`proposals`, `usage_events`, `dsor_*`)** | Proposals, quotes, usage, DSoR decisions/intents/audit | `company_id` (`FORCE ROW LEVEL SECURITY`) | Delete mutable rows; keep legal/audit IDs with personal content erased via appended **erasure record** |
| 2 | **SSoR Case Files (`matters`, `case_records`)** | Append-only proposal history, origins, decisions | `company_id` (`FORCE ROW LEVEL SECURITY`) | Never edit in place — erase personal content & append `erasure` record |
| 3 | **Durable Objects (`ScopeBrimWorkerDO`, `ReviewDraftStore`)** | Conversation state, `api.memo()`, half-finished drafts | `company:<companyId>:...` / `org:<orgId>:user:<userId>` | Delete DO storage keys for target conversation/company |
| 4 | **Cloudflare Workflows (`ProposalLifecycle`)** | Run state & step outputs | `company:<companyId>:proposal:<period>:<slug>` | Cancel/terminate active runs; redact payload references |
| 5 | **R2 Brief/Attachment Storage** | Uploaded brief/receipt files | `org:<companyId>/<proposalId>/<hash>` | Delete all objects under `org:<companyId>/` prefix |
| 6 | **Per-Company Connector Credentials** | Customer OAuth/API tokens for external tools | `companyId` (`ConnectorCredentialVault`) | Hard-delete vault entry on offboarding |
| 7 | **Application Cache (`TenantCache`)** | Short-lived query/template cache | `company:<companyId>:<cacheKey>` | Evict all keys matching `company:<companyId>:` prefix |
| 8 | **Application Logs / MCP Call Logs** | `correlationId`, `companyId`, `tool`, `status` (zero brief text!) | `companyId` | Auto-expire (30 days); zero raw client content stored |
| 9 | **WhatsApp Platform & Phone Links** | Phone-to-member link table + Meta's message copies | `organizationId` (link table) / **External (Meta)** | Unlink phone numbers in DB; **cannot delete Meta's copies** |
| 10 | **AI Gateway & Model Providers (Gemini)** | Provider request/response telemetry | Gateway metadata (`companyId`) / **External (Google)** | Request retention limit; **cannot force-delete past unpaid-tier logs** |
| 11 | **Placeholder Mapping (`placeholder_mappings`)** | Temporary PII tokens for `mask_and_restore` | `company_id` (`FORCE ROW LEVEL SECURITY`) | Auto-purged after **7 days** + erased by `deleteCompany` (`test/privacy/canary.test.ts`) |
| 12 | **Neon pgvector (`documents`, `passages`, `knowledge_passages`)** | Masked customer doc chunks + 1,024-dim `bge-m3` embeddings + shared read-only approved KSoR rules | `org_id` (`FORCE ROW LEVEL SECURITY`) / read-only shared `knowledge_passages` | Delete company `documents` & `passages` via `deleteCompanyWithLineage()` (`ON DELETE CASCADE`); shared approved KSoR stays read-only |
| 13 | **Billing Ledger (`BillingLedger` — invoices & append-only credits)** | Metered accepted-result counts, idempotency keys, monthly invoices, dispute credits (**zero card details**) | `companyId` (`FORCE ROW LEVEL SECURITY` in Postgres target) | Retain anonymized invoice/credit totals for statutory accounting/tax period; erase mutable contact notes (`test/billing/metered-billing.test.ts`) |
| 14 | **Skills & Connection Policies (`SkillsOverMcpRegistry`)** | Per-company custom scoping skills + admin connection allowlists | `companyId` (`FORCE ROW LEVEL SECURITY` in Postgres target) | Delete company skills & allowlist rows on workspace erasure (`test/mcp/skills-over-mcp.test.ts`) |

## CI Test Coverage Map
- **Postgres (`proposals`, `dsor_*`, `documents`, `passages`), Billing Ledger, Skills & Allowlists, SSoR, DOs, Workflows, R2, Cache, Connector Vault, MCP, API, WhatsApp, and Injected-Invoice:** covered offline inside `.github/workflows/scopebrim-ci.yml` (`npm test` → `test/cross-tenant/all-stores.test.ts`, `test/mcp/skills-over-mcp.test.ts`, `test/billing/metered-billing.test.ts`, `test/search/retrieval.test.ts`, `test/contract/dsor-contract.test.ts`, `test/tenant/customer-door.test.ts`, `test/mcp/mcp-server.test.ts`, `test/long-work/long-work.test.ts`, `test/handoff.test.ts`, `test/platform/platform.test.ts`).
- **Live external stores (Neon RLS, live R2, live AI Gateway logs, Meta/WhatsApp):** live staging verification pending deploy.
