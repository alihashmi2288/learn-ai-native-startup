# Deploy Checklist — ScopeBrim (`venture/product/docs/deploy.md`)

> **Rule:** Every change goes to **`scopebrim-staging`** first, passes all tests + cross-tenant checks, and deploys to **`scopebrim-prod`** only with explicit founder approval. **Verified live DB architecture (`2026-12-31`):** Neon project **`Ai native startup`** runs **PostgreSQL `18`** (`Free` plan, `6-hour` PITR window) with **two isolated branches**: **`production`** (`br-billowing-firefly-bogafljr`, `0` real customer records) serving `scopebrim-prod`, and **`staging`** (`br-weathered-bar-bob845p2`, synthetic sandbox `org-scopebrim-sandbox` only) serving `scopebrim-staging` ([neon-branches-prod-staging.png](verification/browser/neon-branches-prod-staging.png)). Upgrade backup retention before onboarding paying agencies.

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

## 3. Deploy Status (Live Verified `2026-12-31` — Free Tier `$0/mo`)
- **`scopebrim-staging`:** https://scopebrim-staging.hashmi-ali2288.workers.dev — **LIVE** (`v0.2.0`, backed by dedicated Neon PG18 **`staging`** branch `br-weathered-bar-bob845p2`; `GET /healthz` → `200` live Neon `SELECT 1`; `GET /.well-known/oauth-protected-resource` + `/mcp` + `/.well-known/oauth-authorization-server` → `200`; `POST /oauth/register` RFC 7591 DCR → `201`; `GET/POST /oauth/authorize` PKCE `S256` + dynamic CSP `form-action`; `POST /oauth/token` → `200`; JSON-RPC `POST /mcp` `4` tools + `2` resources & `GET /api/v1/proposals` behind per-request Neon `org_members` check; **live connected & executed inside BOTH Claude Web and ChatGPT** → `docs/verification/browser/claude.png` & `chatgpt.png`)
- **`scopebrim-prod`:** https://scopebrim-prod.hashmi-ali2288.workers.dev — **LIVE** (`v0.2.0`, backed by isolated Neon PG18 **`production`** branch `br-billowing-firefly-bogafljr` with `0` rows; refuses staging sandbox tokens with `403 MEMBERSHIP_REVOKED_OR_MISSING` — proven in `docs/verification/2026-12-31-live-oauth-and-mcp-probe.md` `O-12`)
- **Live Neon PostgreSQL 18 (`001_scopebrim_rls.sql` + `002_org_members_rls.sql`):** Applied & verified (`scopebrim_app` `rolbypassrls = false`, `FORCE ROW LEVEL SECURITY` across all **6** core tables incl. `org_members`, immediate live revocation verified `10/10` in `docs/verification/2026-12-31-live-staging-security-probe.md`, `12/12` live OAuth 2.1 + branch-isolation probe in `docs/verification/2026-12-31-live-oauth-and-mcp-probe.md`, and live PITR restore drill verified in `docs/restore-drill.md` — `3h42m` rollback, temp branch deleted).
- **Live Cloudflare Worker Secrets attached:** Separate `DATABASE_URL` (dedicated `staging` vs. `production` branch) and `BETTER_AUTH_SECRET` encrypted on `scopebrim-staging` and `scopebrim-prod` (kept strictly out of Git).
- **Still `[PENDING]` on live Workers:** Full Better Auth email/password + SSO org signup UI, live Durable Object / Workflows / Cron bindings, and live Cloudflare Privacy Container NER (Workers Paid plan).
