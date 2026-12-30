# Public API & Webhooks (`venture/docs/product/api-and-integration.md`)

- **Base path:** `/api/v1/` (`venture/product/src/api/public-api.ts`), generated from the exact same `TOOL_REGISTRY` and OpenAPI 3.1 contract as MCP.
- **API Keys:** Scoped per company, stored strictly as **SHA-256 hashes**, and revocable immediately by the organization `owner`. Spoofed `companyId` values in headers or request bodies are refused (`CROSS_TENANT_OVERRIDE_REFUSED`).
- **Signed Webhooks (`venture/product/src/api/proposal-webhook.ts`):** `proposal.ready_for_signoff` events are versioned, company-scoped, and signed with `HMAC-SHA256` via `signApiWebhook()` — verify signatures with `verifyApiWebhook()` before acting.
- **External Adapters (`venture/product/src/dsor/external-adapter.ts`):** Vendor OAuth tokens are stored per company (`org:<orgId>:vendor_token`). Writes re-read state first and treat uncertain outcomes as `OUTCOME_UNKNOWN` with idempotency reconciliation rather than blind retries.
- **Mirror Rule:** External vendor state is live truth; Neon mirrors audit rows + masked `pgvector` embeddings stamped with `sourceId` and `lastSyncedAt` (marked stale past 24 hours).
