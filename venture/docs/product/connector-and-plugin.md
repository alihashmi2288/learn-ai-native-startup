# MCP Connector, Skills & Plugin (`venture/docs/product/connector-and-plugin.md`)

- **Stateless `/mcp` Connector (`venture/product/src/mcp/server.ts`):** Exposes the exact same `TOOL_REGISTRY` used by ScopeBrim's core worker — no duplicated tools and never accepts `company_id` as tool input. Stored brief text is marked `untrustedData: true`.
- **Long Work (`venture/product/src/mcp/long-work.ts`):** Returns a task handle right away backed by durable Workflows, plus `get_job_status` polling for apps without task/event support.
- **Skills over MCP (`venture/product/src/mcp/skills-server.ts`):** Serves `scope-risk-triage` (shared, expert-approved) and per-company agency defaults (**`Cache-Control: private, no-store`**, owner-approved only). Admin connection allowlists are re-checked on every call (`CONNECTION_NOT_ALLOWED`).
- **Claude Plugin (`venture/plugin/`, `v0.1.0`):** Contains `.claude-plugin/plugin.json` and 3 lightweight commands (`/proposal-status`, `/open-questions`, `/triage-brief`). Note: live directory listings are `[PENDING staging URL & directory review]`; direct URL install remains supported independently of marketplace approvals.
