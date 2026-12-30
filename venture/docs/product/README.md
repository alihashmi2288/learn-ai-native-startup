# ScopeBrim Product Documentation (`venture/docs/product/`)

> Written directly from what **ScopeBrim's code does today** so a customer's team can set up and use the product without the founder. Every feature below cites the actual module path; unlaunched live items are clearly marked `[PENDING]`.

## Getting Started (5 Steps)
1. **Create or join your organization:** Your owner invites staff inside your Better Auth organization (`owner`, `reviewer`, or `viewer`). Company isolation comes strictly from your verified session — never from typed text.
2. **Choose how to connect:**
   - **Direct URL install (works in Claude / ChatGPT / MCP hosts):** Add your workspace's `/mcp` URL (`https://...`, `[PENDING live domain]`) and sign in with your org account (or enterprise SSO once enabled).
   - **Claude plugin (`v0.1.0`):** Load `venture/plugin/` (commands: `/proposal-status`, `/open-questions`, `/triage-brief`).
   - **API / webhooks:** Create a scoped, revocable key (stored as SHA-256 hash only) for `/api/v1/`.
3. **Run your first brief:** Submit a client brief (single currency per proposal — mixed currencies are rejected explicitly). Only **approved** rules from the knowledge record are cited; draft rules are blocked.
4. **Review & approve:** Open the interactive review screen (or text summary + signed 7-day approval link). **Only human-accepted proposals are billed** (`rejected drafts = $0`).
5. **Try safely first:** Use the nightly-reset sandbox tenant (`org-scopebrim-sandbox`) with made-up data before inviting clients or loading real briefs (`venture/docs/enterprise/demo.md`).

## Documentation Index
- [Roles & Permissions](./roles-and-permissions.md)
- [Review Screens & Text Fallback](./review-screens.md)
- [MCP Connector, Skills & Plugin](./connector-and-plugin.md)
- [Public API & Webhooks](./api-and-integration.md)
- [Data Protection, Privacy Filter & Deletion](./data-and-deletion.md)
- [FAQ](./faq.md)
