# Raw Live Staging Security & Immediate-Revocation Probe — ScopeBrim (`2026-12-31`)

> **Target:** Live `https://scopebrim-staging.hashmi-ali2288.workers.dev` backed by live Neon PostgreSQL 17 (`001_scopebrim_rls.sql` + `002_org_members_rls.sql`, `SET LOCAL ROLE scopebrim_app` `NOBYPASSRLS`, `FORCE ROW LEVEL SECURITY` on 6 tables). Synthetic temporary `org_members` row seeded and deleted in `finally`.

## Result: **`10 / 10` PASSED (`0` leaks, `0` bypasses)**

| Vector | Attack / Check Executed Live on Staging | HTTP Status | Expected | Result |
| :---: | --- | :---: | :---: | :---: |
| `V-01` | `GET /healthz` runs live Neon `SELECT 1` & reports `liveMembershipRevocation: true` | `200` | `200` | **PASS** |
| `V-02` | Unauthenticated `POST /mcp` refused (`MISSING_BEARER_TOKEN`) | `401` | `401` | **PASS** |
| `V-03` | Forged Bearer HMAC signature refused (`INVALID_SIGNATURE`) | `401` | `401` | **PASS** |
| `V-04` | Expired signed Bearer token refused (`TOKEN_EXPIRED`) | `401` | `401` | **PASS** |
| `V-05` | Cross-tenant `?company_id=org-other` query override refused (`CROSS_TENANT_OVERRIDE_REFUSED`) | `403` | `403` | **PASS** |
| `V-06` | Cross-tenant `x-company-id: org-other` header override refused (`CROSS_TENANT_OVERRIDE_REFUSED`) | `403` | `403` | **PASS** |
| `V-07` | Token missing `proposal:read` scope refused (`INSUFFICIENT_SCOPE`) | `403` | `403` | **PASS** |
| `V-08` | Active member with valid signed token reads live Neon forced-RLS `/api/v1/proposals` | `200` | `200` | **PASS** |
| `V-09` | SQL/prompt-injection & bad currency/decimal quote rejected on live `/mcp` (`-32602`) | `200` (`-32602`) | `-32602` | **PASS** |
| `V-10` | **Revoked member (`active = false` in Neon) IMMEDIATELY refused on very next live request with the same unexpired token (`MEMBERSHIP_REVOKED_OR_MISSING`)** | **`403`** | **`403`** | **PASS** |

*Note:* Interactive Better Auth OAuth login pages, LLM Promptfoo jailbreak suite (`promptfooconfig.yaml`), and independent external human security/legal sign-off remain tracked separately in `venture/docs/security-review.md`.
