# ScopePilot Product (`venture/product/`) — Engineering Rules

## Pinned Target Versions (Checked Dec 2026 — Do Not Bump Blindly)
> *Note: `package.json` currently installs only `typescript`, `vitest`, and `@types/node` for the zero-cost offline Step 16 comparison. Install the pinned runtime packages below only when moving to live Workers/DO deploys (Step 18+).*

- Node.js: `24.x` (TypeScript strict mode, Zod 4 from Step 17)
- `agents`: `0.35.x` (first release supporting Pi 1.8)
- `@earendil-works/pi-durable`: `1.8.x` (SQLite storage migration is one-way; test on dev branch first)
- `@earendil-works/pi-ai`: `1.8.x`
- `@openai/agents`: `0.23.x` (comparison baseline only)
- Cloudflare CLI (`cf`): `1.0.x` with typed `cloudflare.config.ts` (`exports.durableObject` with `storage: "sqlite"`)

## Non-Negotiable Rules
1. **Read installed docs before guessing APIs:** Read `node_modules/@earendil-works/pi-durable/README.md` before calling any Pi Durable API. Never guess experimental APIs.
2. **Replay safety (rails):** Tools with side effects save their idempotency key with `api.memo()` *before* calling external systems. Never blindly retry `OUTCOME_UNKNOWN`.
3. **Tenant isolation (rails):** Company/tenant ID ALWAYS comes from verified Better Auth sign-in (Step 20+), never from tool input, headers, documents, or the model.
4. **Secrets & PII:** Never write keys, connection strings, or real customer data into source files or Git. Use `.dev.vars` (git-ignored) and Worker secrets.
5. **No AI git commits/pushes:** I review every diff, commit, tag, and push myself.
6. **Budget discipline:** Stay inside `$0–$20/month` (free tiers first; ask before creating cloud resources or deploying).
