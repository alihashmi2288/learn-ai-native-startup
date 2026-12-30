# Verifiable Portfolio — ScopeBrim (`venture/docs/story/portfolio.md`)

> Everything a **stranger can verify independently** without taking the founder's word for it. Unfinished live links stay honestly marked **`[PENDING]`**.

## 1. Public Work & Source Code
- **Repository (fork):** https://github.com/alihashmi2288/learn-ai-native-startup *(chronological tags `step-00-done` → `step-51-done`, `step-34-done` + live-stack update ready to push)*
- **Automated CI & local checks:** `.github/workflows/scopebrim-ci.yml` (`npm ci`, `as never` guard, KSoR rule validator, TypeScript 7.1.2 `typecheck`, **`130/130` Vitest 5.1.2 tests locally across `35` files** incl. live Neon PostgreSQL 17 `NOBYPASSRLS` & 100-text regional privacy eval — CI skips live Neon without `DATABASE_URL`, **`0` `npm audit` vulnerabilities**)
- **Zero secrets / zero PII hygiene:** Verified per step with `work-checker` (`secrets` & `people` → `0` exceptions)

## 2. Product & Demo
- **Claude plugin (`v0.1.0`):** `venture/plugin/` (`.claude-plugin/plugin.json`, 3 commands, local gate tests passing)
- **Live Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev (`/healthz` `200` w/ live Neon `SELECT 1` `databaseConnected: true` + `x-correlation-id`, `/.well-known/oauth-protected-resource` `200`, Web Crypto Bearer JSON-RPC `/mcp` & live Neon forced-RLS `/api/v1/proposals` refusing unsigned requests with `401`)
- **Live Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev (`/healthz` `200` w/ live Neon `SELECT 1` `databaseConnected: true` + `x-correlation-id`, `/.well-known/oauth-protected-resource` `200`, Web Crypto Bearer JSON-RPC `/mcp` & live Neon forced-RLS `/api/v1/proposals` refusing unsigned requests with `401`)
- **Directory listings:** **`[PENDING directory review]`**
- **Sandbox walkthrough (synthetic only):** `venture/docs/enterprise/demo.md` (`org-scopebrim-sandbox`)

## 3. Certifications & Reviews
- **Academy track:** *The AI-Native Founders Academy* — Steps 00–50 built & tagged *(PCSF-F exam prep Steps 52–54 not yet taken)*
- **SOC 2 / Security certification:** **None** (pre-launch prep only — `venture/docs/security/framework-review.md`)
- **External agency estimator sign-off on 20 KSoR rules:** **`[PENDING]`**

## 4. Case Study & Client Reference
- **Published case study:** **`[PENDING first signed pilot & written approval]`** (`venture/docs/story/case-study.md`)
- **Reference contact (by role, with written permission):** **`[PENDING — none requested yet]`**
- **Defence videos (Steps 6, 15, 24, 27, 35, 42, 51 — all 7 public & verified playable without sign-in):**
  - Defence 1 (Step 06): https://youtu.be/eMiEOIlMs8I (`4:50`)
  - Defence 2 (Step 15): https://youtu.be/q8FwgjikBA8 (`4:09`)
  - Defence 3 (Step 24): https://youtu.be/idHYkjmpOrY (`4:56`)
  - Defence 4 (Step 27): https://youtu.be/PvJWClHiTRI (`3:32`)
  - Defence 5 (Step 35): https://youtu.be/zflk8h-iTZA (`4:53`)
  - Defence 6 (Step 42): https://youtu.be/b5IvQjbvQO4 (`4:47`)
  - Defence 7 (Step 51 Capstone): https://youtu.be/3f48rZZ9PVc (`9:56`)
