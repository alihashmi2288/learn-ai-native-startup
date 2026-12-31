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
- **Target Release (`v0.2.1`, local tests + Neon `003` migration verified `2026-12-31`):** Unified Cloudflare Worker (`src/index.ts`) powered by `@modelcontextprotocol/server@^2.6.0` + `agents/mcp/server` `createMcpHandler` + `@modelcontextprotocol/ext-apps@^2.2.0` (`ui://scopebrim/proposal-review.html` and `ui://scopebrim/dashboard.html`), full `TOOL_REGISTRY` + `DsorDoor` + `NativeNeonProposalAdapter` SQL, per-user PBKDF2-SHA256 email/password OAuth 2.1 PKCE (`S256`) + RFC 7591 DCR + atomic single-use `oauth_auth_codes`, `ScopeBrimWorkerDO` SQLite Durable Object, and Monday cron trigger (`0 8 * * 1`).
- **`scopebrim-staging`:** https://scopebrim-staging.hashmi-ali2288.workers.dev — **LIVE (`v0.2.1`, Version `527a83db-c982-4fb4-8567-4587447772e3`)** backed by dedicated Neon PG18 **`staging`** branch `br-weathered-bar-bob845p2` (migrated through `003_dsor_and_oauth_rls.sql` with two isolated synthetic orgs `org-harbor-studio` & `org-crescent-digital`; verified live end-to-end in **both Claude Web and ChatGPT** with live interactive MCP Apps `show_review_screen` & `show_dashboard`, `HIGH` risk R1–R3 triage, per-user PBKDF2-SHA256 OAuth 2.1 PKCE, `400 CODE_ALREADY_USED` replay block, and zero cross-tenant leakage).
- **`scopebrim-prod`:** https://scopebrim-prod.hashmi-ali2288.workers.dev — **LIVE (`v0.2.1`, Version `76ab5957-3374-44d1-99fa-2f31c09f1c8a`)** backed by isolated Neon PG18 **`production`** branch `br-billowing-firefly-bogafljr` — **schema migrated through `003_dsor_and_oauth_rls.sql` (9 `FORCE ROW LEVEL SECURITY` tables) and verified at `0` rows across all 9 tables** (zero synthetic or customer data; refuses staging sandbox tokens).
- **Live Neon PostgreSQL 18 (`001_scopebrim_rls.sql`, `002_org_members_rls.sql`, `003_dsor_and_oauth_rls.sql`):** Schema verified on `production` (`scopebrim_app` `rolbypassrls = false`, `FORCE ROW LEVEL SECURITY` across all **9** tables: `case_records`, `dsor_audit`, `dsor_decisions`, `dsor_intents`, `oauth_auth_codes`, `org_members`, `passages`, `proposals`, `usage_events`; live `NativeNeonProposalAdapter` + single-use OAuth code proof in `test/db/neon-live-rls.test.ts`; immediate live revocation verified `10/10` in `docs/verification/2026-12-31-live-staging-security-probe.md`; `12/12` live OAuth 2.1 + branch-isolation probe in `docs/verification/2026-12-31-live-oauth-and-mcp-probe.md`; live PITR restore drill verified in `docs/restore-drill.md` — `3h42m` rollback, temp branch deleted).
- **Live Cloudflare Worker Secrets attached:** Separate `DATABASE_URL` (dedicated `staging` vs. `production` branch) and `BETTER_AUTH_SECRET` encrypted on `scopebrim-staging` and `scopebrim-prod` (kept strictly out of Git).
- **Still `[PENDING]` on live Workers:** External SSO / Better Auth self-serve org signup portal, Cloudflare Workflows binding (paid tier), and live Cloudflare Privacy Container NER (Workers Paid plan).
