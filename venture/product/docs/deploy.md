# Deploy Checklist — ScopeBrim (`venture/product/docs/deploy.md`)

> **Rule:** Every change goes to **`scopebrim-staging`** first, passes all tests + cross-tenant checks, and deploys to **`scopebrim-prod`** only with explicit founder approval. **Current pre-pilot DB note (`2026-12-30`, `0` real users):** both `scopebrim-staging` and `scopebrim-prod` currently point to the Neon **`staging` branch** inside the `$0/mo` cap; a dedicated Neon **`production` branch** is created before the first real pilot company signs on.

## 1. Pre-Deploy Gate (Run Locally First)
- [ ] `npm run typecheck` — 0 errors
- [ ] `npm test` — all unit, DSoR contract, handoff, cross-tenant, MCP, screen, long-work, metrics, and import tests passing
- [ ] `work-checker secrets` & `people` — 0 exceptions
- [ ] Cloudflare billing alert enabled inside `$0–$20/month` cap
- [ ] Paid Services tier verified before serving any EEA / Switzerland / UK user (see `venture/docs/privacy-notice.md`)
- [ ] Security docs release check: verify whether this release changes `venture/docs/security/security-page.md`, `subprocessors.md`, or `questionnaire.md`, and update them alongside the code

## 2. Secrets (Founder Runs Manually — Never Commit)
```powershell
# Staging secrets (run inside venture/product/)
npx cf workers secrets update GEMINI_API_KEY --env staging
npx cf workers secrets update APPROVAL_HMAC_SECRET --env staging
npx cf workers secrets update WEBHOOK_HMAC_SECRET --env staging
npx cf workers secrets update BETTER_AUTH_SECRET --env staging
npx cf workers secrets update DATABASE_URL --env staging

# Production secrets (separate keys & Neon production branch!)
npx cf workers secrets update GEMINI_API_KEY --env production
npx cf workers secrets update APPROVAL_HMAC_SECRET --env production
npx cf workers secrets update WEBHOOK_HMAC_SECRET --env production
npx cf workers secrets update BETTER_AUTH_SECRET --env production
npx cf workers secrets update DATABASE_URL --env production
```

## 3. Deploy Status (Live Verified `2026-12-30` — Free Tier `$0/mo`)
- **`scopebrim-staging`:** https://scopebrim-staging.hashmi-ali2288.workers.dev — **LIVE** (`GET /healthz` → `200` running live Neon `SELECT 1` with `databaseConnected: true`, `authConfigured: true`, `x-correlation-id`; `GET /.well-known/oauth-protected-resource` → `200`; Web Crypto Bearer JSON-RPC `POST /mcp` & live Neon forced-RLS `GET /api/v1/proposals` refusing unsigned/forged requests with `401` and cross-tenant overrides with `403`)
- **`scopebrim-prod`:** https://scopebrim-prod.hashmi-ali2288.workers.dev — **LIVE** (same live endpoints verified `200`/`401`/`403`; currently shares Neon `staging` branch pre-pilot with `0` real customer records)
- **Live Neon PostgreSQL 17 (`001_scopebrim_rls.sql`):** Applied & verified (`scopebrim_app` `rolbypassrls = false`, `FORCE ROW LEVEL SECURITY` across all 5 core tables, Company A vs. Company B isolation & append-only audit guard passed in `test/db/neon-live-rls.test.ts`).
- **Live Cloudflare Worker Secrets attached:** `DATABASE_URL` and `BETTER_AUTH_SECRET` encrypted on both `scopebrim-staging` and `scopebrim-prod` (kept strictly out of Git).
- **Still `[PENDING]` on live Workers:** Better Auth interactive sign-in pages (`/api/auth/sign-in`, `/.well-known/oauth-authorization-server`), per-request DB membership lookup on live `/mcp`, live Durable Object / Workflows / Cron bindings, and dedicated Neon `production` branch before real pilot data.
