# Deploy Checklist — ScopeBrim (`venture/product/docs/deploy.md`)

> **Rule:** Every change goes to **`scopebrim-staging`** (Neon `dev` branch) first, passes all tests + cross-tenant checks, and deploys to **`scopebrim-prod`** (Neon `production` branch) only with explicit founder approval.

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

## 3. Deploy Status
- `scopebrim-staging`: **`[PENDING — not deployed yet; staying offline inside $0–$20/mo cap until pilot sponsors are confirmed]`**
- `scopebrim-prod`: **`[PENDING]`**
