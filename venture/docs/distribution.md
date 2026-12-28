# Distribution Strategy: Four Separate Deliverables — ScopeBrim (`venture/docs/distribution.md`)

> Never assume one package fits every host. Each route reaches customers differently, carries its own review rules, and keeps **paid checks on ScopeBrim's server** (*free door, paid work*).

| Deliverable | What It Ships | Who It Reaches | Host Review & Rules | What It Does NOT Include |
| --- | --- | --- | --- | --- |
| **1. Claude Plugin (`venture/plugin/`)** | Shared skill ref, 3 commands (`/proposal-status`, `/open-questions`, `/triage-brief`), remote `/mcp` URL, `CHANGELOG.md` (`v0.1.0`) | Claude Code / plugin-capable Claude apps | Semver versioning, clean manifest, zero embedded secrets | Worker source code, pricing engine, DB credentials, customer data |
| **2. Claude Connector Directory Listing** | Remote `/mcp` listing package (`venture/docs/listing/claude-directory/`) | Claude Web & Desktop users searching directory | Anthropic connector FAQ + privacy/subprocessor disclosure + reviewer test account | Plugin commands bundled as files; never a prerequisite for direct URL installs |
| **3. ChatGPT Apps Submission** | Remote `/mcp` + `ui://` MCP Apps screens (`venture/docs/listing/chatgpt-apps/`) | ChatGPT users browsing apps directory | OpenAI Apps SDK submission rules, light/dark UI, text fallback, privacy & test account | Anthropic-specific plugin manifest |
| **4. Direct Installation by URL** | Customer pastes `https://api.scopebrim.example/mcp` directly in their AI app | Any MCP-compatible client & direct web buyers | ScopeBrim's own OAuth + Better Auth org allowlist | Zero dependency on any directory's approval or fee changes |

## PPP Strategy & Independence
- **Why keep Direct URL Install on Day 1?** Piggybacking on a directory creates platform/incumbent-term dependency. Direct URL installation keeps ScopeBrim reachable even if a marketplace delays approval (approval is the directory's decision, not ours) or changes revenue-share terms.
