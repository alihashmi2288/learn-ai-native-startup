# ScopeBrim Plugin (`v0.1.0`) — Free Door, Paid Work

This plugin is **free to install** and contains **zero paid worker logic, secrets, or customer data**. Its manifest lives at `.claude-plugin/plugin.json` (per Anthropic's Claude Code plugin spec; `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, and `termsOfServiceUrl` are `[PENDING live domain]`). Every read/write, deterministic quote, tenant check, and billing check runs strictly on ScopeBrim's server via the remote `/mcp` connector.

## Local Install & Staging Test
- Load `venture/plugin/` in Claude Code / plugin-capable host once the live staging URL replaces `https://api.scopebrim.example/mcp`.
- Try `/proposal-status`, `/open-questions`, and `/triage-brief` first as an **unpaid** synthetic company (must return `PAYMENT_REQUIRED` + external payment URL for `/triage-brief`), then as a **paid** synthetic company.
