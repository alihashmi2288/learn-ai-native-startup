# Deploy Checklist — ScopeBrim (`venture/product/docs/deploy.md`)

> **Rule:** Every change goes to **`scopebrim-staging`** first, passes all tests + cross-tenant checks, and deploys to **`scopebrim-prod`** only with explicit founder approval. **Verified live DB note (`2026-12-31`):** Neon project **`Ai native startup`** runs **PostgreSQL `18`** (`Free` plan, `6-hour` PITR window) with a single default branch literally named **`production`** (`br-billowing-firefly-bogafljr`); both Workers currently share that pre-pilot branch (`0` real customer records). Add a dedicated `staging` branch & longer backup retention before onboarding paying agencies.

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
- **Live Neon PostgreSQL 18 (`001_scopebrim_rls.sql` + `002_org_members_rls.sql`):** Applied & verified (`scopebrim_app` `rolbypassrls = false`, `FORCE ROW LEVEL SECURITY` across all **6** core tables incl. `org_members`, immediate live revocation verified `10/10` in `docs/verification/2026-12-31-live-staging-security-probe.md`, and live PITR restore drill verified in `docs/restore-drill.md` — `3h42m` rollback, temp branch deleted).
- **Live Cloudflare Worker Secrets attached:** `DATABASE_URL` and `BETTER_AUTH_SECRET` encrypted on both `scopebrim-staging` and `scopebrim-prod` (kept strictly out of Git).
- **Still `[PENDING]` on live Workers:** Better Auth interactive sign-in pages (`/api/auth/sign-in`, `/.well-known/oauth-authorization-server`), live Durable Object / Workflows / Cron bindings, and dedicated Neon `production` branch before real pilot data.
