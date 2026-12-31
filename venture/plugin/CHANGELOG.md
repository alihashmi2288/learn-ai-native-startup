# Changelog — ScopeBrim Plugin

## 0.2.0 — 2026-12-31
- Pointed `mcpServers.scopebrim.url` to live staging Cloudflare Worker (`https://scopebrim-staging.hashmi-ali2288.workers.dev/mcp`) backed by OAuth 2.1 PKCE (S256), RFC 7591 Dynamic Client Registration, and dedicated Neon PostgreSQL 18 `staging` branch forced RLS.
- Replaced `.example` documentation/support/privacy/terms placeholders with live repository doc URLs.

## 0.1.0 — 2026-12-29
- Initial versioned plugin scaffold (`free door, paid work`).
- Bundles shared skill reference (`scope-risk-triage`), 3 commands (`/proposal-status`, `/open-questions`, `/triage-brief`), and remote `/mcp` connector URL placeholder.
- Contains zero paid logic, zero worker code, zero database credentials, and zero customer data.
