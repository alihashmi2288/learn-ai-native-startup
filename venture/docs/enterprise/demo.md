# Sandbox Tenant & Scripted Demo Walkthrough (`venture/docs/enterprise/demo.md`)

> Self-serve prospect environment using **100% made-up data (`isSynthetic: true`)** inside tenant **`org-scopebrim-sandbox`**.
> Enforced in code (`venture/product/src/auth/sso-and-sandbox.ts`): the sandbox **cannot** read or touch any real customer workspace, and resets cleanly **nightly** via scheduled job (`resetNightly()`).

## Safety Rules
- Zero real client names, briefs, emails, or PII ever enter `org-scopebrim-sandbox`.
- Sandbox attempts to read a real customer record return `SANDBOX_CANNOT_ACCESS_CUSTOMER_DATA`.
- Nightly reset (`02:00 UTC` / `07:00 PKT` Cron target) deletes all prospect trial edits and restores the exact clean seed fixtures.

## 5-Minute Scripted Walkthrough (Works Live or Offline)

1. **Open Sandbox Workspace (`org-scopebrim-sandbox`):**
   - Show the 2 pre-seeded synthetic proposals:
     - `sbx-prop-001` — *Northwind Bakeries Storefront Redesign* (`USD`, `awaiting_approval`, `$3,300.00` exact minor units `330000`)
     - `sbx-prop-002` — *Sample SaaS Analytics MVP* (`USD`, `draft`, `$4,800.00` exact minor units `480000`)
2. **Show Risk Triage & Approved-Only Citations:**
   - Run `scope-risk-triage` on a sample brief with mixed currency (`USD` + `AED`) or missing acceptance criteria → show deterministic rejection/warning (`draft` rules never cited).
3. **Show Interactive Review Screen (and Text Fallback):**
   - Open `ui://scopebrim/proposal-review.html` for `sbx-prop-001` (or show `formatReviewTextAnswer()` for text-only apps) — point out exact exclusions and human-approval requirement.
4. **Show Enterprise SSO Isolation:**
   - Explain how each customer's own OIDC/SAML identity provider links strictly to their `organizationId` — signing in via `alpha.example` can never enter `org-beta` or `org-scopebrim-sandbox`.
5. **Show Clean Nightly Reset:**
   - Mutate a sandbox draft (`sbx-prop-trial`), trigger `resetNightly()`, and confirm the sandbox returns to its exact 2 clean seed proposals.
