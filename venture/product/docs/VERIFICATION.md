# Verification Evidence Package — ScopeBrim (`venture/product/docs/VERIFICATION.md`)

> Covers all 4 levels of verification for the tagged Step 34 commit (updated `2026-12-30`). Honest status: **Levels 1–2 verified**; **Levels 3–4 pending interactive Better Auth OAuth + Anthropic API key + live client screenshots** (staging/prod Workers with JSON-RPC `/mcp` & live Neon RLS are deployed).

| Level | Scope | Command / Evidence | Result |
| --- | --- | --- | --- |
| **Level 1 — Code & Unit Contracts** | TypeScript strict check, DSoR contract, durable worker, handoff, auth, MCP, screens, long-work, metrics, import, platform, privacy, retention, KSoR & connector-eval structure | `cd venture/product && npm run typecheck && npm test` | **PASS (offline)** — see `step-34-every-client-every-release/NOTES.md` for exact test counts |
| **Level 2 — Cross-Tenant, Retrieval & CI Gate** | All 12 stores isolated, Company A abstains when B is closest, 22-Q retrieval eval, 42-Q `connector.jsonl` schema gate, `ksor` frontmatter/draft gate, `as never` guard | `.github/workflows/scopebrim-ci.yml` + `test/evals/connector-eval.test.ts` + `test/search/retrieval.test.ts` | **PASS (offline)** |
| **Level 3 — Live MCP Calls vs. Oracle** | Call staging `/mcp` with real Claude API MCP connector against all 12 cases in `docs/verification/oracle.md` | `evals/connector/promptfooconfig.yaml` + `.github/workflows/scopebrim-weekly-eval.yml` | **`[PENDING LIVE BETTER AUTH OAUTH + ANTHROPIC KEY]`** |
| **Level 4 — Real Browser & Client Screenshots** | Drive real browser (`playwright` / Chrome MCP — founder sign-in only) + manual pass in Claude Web, Claude Desktop, ChatGPT | `docs/verification/browser/`, `claude.png`, `claude-desktop.png`, `chatgpt.png` | **`[PENDING LIVE CLIENT SCREENSHOTS]`** |

## What Failed & What I Changed
- Deliberate CI-gate sanity check verified in `test/evals/connector-eval.test.ts`: injecting an unknown tool name into a fixture causes the validator function to reject immediately, proving bad tool renames block releases.

## What This Does Not Prove
- Does **not** prove live Claude/ChatGPT UI rendering, live Anthropic API tool-choice scores, live `bge-m3` cosine thresholds, live Neon RLS Postgres policies, or real customer satisfaction / PMF.
- Browser driver selection is **deferred until live staging deploy** (will choose Playwright or Chrome DevTools MCP with founder manual sign-in).
