# ScopeBrim Plugin (`v0.2.0`) — Free Door, Paid Work

This plugin is **free to install** and contains **zero paid worker logic, secrets, or customer data**. Its manifest lives at `.claude-plugin/plugin.json` (per Anthropic's Claude plugin spec) and points at ScopeBrim's live staging MCP connector (`https://scopebrim-staging.hashmi-ali2288.workers.dev/mcp`). Every read/write, deterministic quote, tenant check, and billing check runs strictly on ScopeBrim's server via OAuth 2.1 PKCE + live Neon PostgreSQL 18 forced RLS.

## Local Install & Staging Test
- Upload/load `venture/plugin/` in Claude Web (`https://claude.ai/plugins/new/upload`) or Claude Code.
- Try `/proposal-status`, `/open-questions`, and `/triage-brief` first as an **unpaid** synthetic company (must return `PAYMENT_REQUIRED` + external payment URL for `/triage-brief`), then as a **paid** synthetic company.
