# Enterprise Gap Analysis — ScopeBrim (`venture/docs/enterprise/gap-analysis.md`)

> Three target enterprise-tier accounts described **by segment and size only** (zero real names or contact details in Git).
> **Honest evidence note:** ScopeBrim has `0` live enterprise procurement calls yet. Requirements below reflect **public procurement checklists for software suppliers to agencies/consultancies** mapped honestly against what exists in our repo today.

## Target Accounts (Segment & Size Only)
- **Account 1:** Mid-size Digital Agency (`15–40` staff, PK/UAE/UK distributed delivery team)
- **Account 2:** Multi-brand Web Consultancy / Studio Network (`40–120` staff, EU/UK enterprise clients)
- **Account 3:** Managed IT & Custom Dev Shop (`25–60` staff, regulated client briefs)

## Requirements Matrix (What Buyers Ask vs. What We Have Today)

| Requirement | Team | Acc 1 (15–40) | Acc 2 (40–120) | Acc 3 (25–60) | Have It Today? | Repo Evidence / Gap |
| --- | --- | --- | --- | --- | --- | --- |
| **Single Sign-On (OIDC / SAML per company)** | Security / IT | **Yes** | **Yes** | **Yes** | **Yes (offline model + tests)** | Built in `src/auth/sso-and-sandbox.ts` (`test/auth/sso-and-sandbox.test.ts`); live Better Auth IdP test `[PENDING staging deploy]` |
| **Tenant isolation & forced RLS** | Security | Yes | Yes | Yes | Yes (offline + SQL) | `FORCE ROW LEVEL SECURITY` + `NOBYPASSRLS` target + `test/cross-tenant/all-stores.test.ts` |
| **Subprocessor list (incl. model providers)** | Legal / Privacy | Yes | Yes | Yes | Yes | `venture/docs/security/subprocessors.md` (updated per release) |
| **Product docs for customer staff** | Procurement | Yes | Yes | Yes | Yes (Step 47) | `venture/docs/product/` (7 focused pages checked against code) |
| **Sandbox tenant with made-up data** | Procurement / Sales | Yes | Yes | Yes | Yes (offline + nightly reset) | `src/auth/sso-and-sandbox.ts` + `venture/docs/enterprise/demo.md` |
| **Support playbook & realistic response times** | Procurement | Yes | Yes | Yes | Yes (Step 47) | `venture/docs/enterprise/support-playbook.md` (PKT hours; backup approver `[PENDING]`) |
| **Contractual SLA backed by live measurements** | Legal / Finance | Nice-to-have | **Yes** | **Yes** | **Partial (NOT live-backed yet)** | `venture/docs/enterprise/service-levels.md` flags live uptime/throughput as `[PENDING staging/prod]` |
| **Paid-tier AI provider terms (no training / DPA)** | Legal / Privacy | Yes | Yes | Yes | **Gap** | Free-tier Gemini is **synthetic only**; Paid Services + DPA required before any real client brief |
| **SOC 2 Type I / external security audit** | Security | No | **Yes** | **Yes** | **Gap** | `framework-review.md` is prep only — **not SOC 2 certified**; external review `[PENDING]` |
| **Regional data pinning (EU/UK region)** | Legal | No | **Yes** | No | **Gap** | Neon region pinned at project creation (`[PENDING live prod region]`) |
| **Dedicated database per company** | Security | No | No | Optional | **Deferred** | Shared forced-RLS tables today; separate DB only when contract revenue covers infra + ops (19.7) |
| **On-premises / self-hosted install** | IT | No | No | Maybe | **Refused (non-core)** | One-off build would hurt moat & solo capacity; offer direct URL MCP + dedicated DB later instead |

## Prioritized Plan (Build What Blocks All Three First)
1. **Shared blocker #1 — SSO per company (OIDC & SAML):** **Built in Step 47** (`src/auth/sso-and-sandbox.ts`) using Better Auth's organization-linked SSO model (never a separate sign-in system).
2. **Shared blocker #2 — Self-serve team docs, support playbook, and sandbox:** **Built in Step 47** (`venture/docs/product/`, `support-playbook.md`, `demo.md`).
3. **Blocker #3 before real buyer data — Paid AI tier + DPA + lawyer-reviewed privacy/terms:** Required before Account 1, 2, or 3 uploads a real brief (Step 24 Paid Services gate).
4. **Blocker #4 for Accounts 2 & 3 — Live staging/prod measurements for SLAs + external security review:** Complete live Neon/Workers load test & 30+ day SLO log before signing contractual uptime SLAs or claiming SOC 2 readiness.
5. **Moat check (one-off requests):** Decline on-premises installs for a single buyer; prioritize improvements that strengthen shared scoping rules, connectors, and tenant walls across all accounts.
