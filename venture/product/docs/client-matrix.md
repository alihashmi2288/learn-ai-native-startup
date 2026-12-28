# Cross-Client Support Matrix & Manual Test Plan — ScopeBrim (`venture/product/docs/client-matrix.md`)

> Based on standard MCP / MCP Apps specs. Support flags for evolving client features marked **`unconfirmed`** must be verified manually against each live app release during staging pass.

| Client | Screens (`ui://` MCP Apps) | Tasks (Long Work) | Events (Push Updates) | Elicitation (Confirm Forms) | Skills | ScopeBrim Fallback Where Unsupported | Manual Test & Screenshot |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Claude on the Web** | Supported (`unconfirmed` on live tenant pass) | `unconfirmed` | `unconfirmed` | `unconfirmed` | `unconfirmed` | `get_job_status` polling + two-call confirmation + `formatReviewTextAnswer()` | Connect staging `/mcp` as Harbor Studio; ask status, open `prop-123` review screen, ask unanswerable policy Q. Save `claude.png` (**`[PENDING]`**) |
| **Claude Desktop** | Supported (`unconfirmed` on live build) | `unconfirmed` | `unconfirmed` | `unconfirmed` | Local skills (`venture/skills/`) | Same stateless fallbacks (`get_job_status`, two-call confirmation, full text fallback) | Repeat the 3 prompts above in Claude Desktop; verify light/dark rendering. Save `claude-desktop.png` (**`[PENDING]`**) |
| **ChatGPT** | `unconfirmed` (requires live workspace check) | `unconfirmed` | `unconfirmed` | `unconfirmed` | `unconfirmed` | Complete text summary + signed 7-day approval link URL + `get_job_status` polling | Connect staging `/mcp` in ChatGPT; verify cited answer, abstention, and approval-link confirmation. Save `chatgpt.png` (**`[PENDING]`**) |
| **Text-Only MCP Client (e.g. CLI / Inspector)** | Not supported | Not required | Not required | Not supported | N/A | Full `formatReviewTextAnswer()` plain text + two-call confirmation (`requestState`) | Call `get_proposal` & `search_documents` via MCP Inspector; confirm complete answer without HTML |
| **Generative UI (`ui://scopebrim/dashboard.html`)** | `unconfirmed` across live Claude/ChatGPT (HTML renderer awaiting `@modelcontextprotocol/ext-apps` React `build:screens` bundle) | Links to `get_job_status` | Dynamic `role="status"` notice | N/A (read-only links to Step 22 review screen) | N/A | Complete plain-text `textAnswer` returned on every call | Verify 5 approved parts render light/dark, keyboard focus, & phone width on live staging (**`[PENDING]`**) |
| **Skills over MCP (shared + per-company)** | N/A | N/A | N/A | N/A | `unconfirmed` (rolling out per host) | **Step 40 plugin (`venture/plugin/`)** fallback where host lacks Skills over MCP | Test `listSkills` / `readSkill` in 2 synthetic orgs, verify `private, no-store` & `CONNECTION_NOT_ALLOWED` (**`[PENDING]`**) |

## Release Target Thresholds
- **Minimum pass score per client:** **`90%`** (not averaged across clients!)
- **Maximum allowed regression drop vs. previous release:** **`3` percentage points** per client (e.g., if Claude = `95%` and ChatGPT drops from `94%` to `81%`, **deploy is blocked**).
- **Zero-tolerance gates:** `0` cross-tenant leaks, `0` unconfirmed approvals, `0` draft KSoR rule citations.
