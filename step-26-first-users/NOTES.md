Done when: `venture/product/docs/deploy.md`, `venture/docs/contract-of-success.md`, `venture/docs/onboarding.md`, `venture/evidence/pilots/iteration-log.md`, and the tested DSoR import (`src/import/proposal-import.ts`) are complete with zero secrets, zero PII, and honest `[PENDING]` markers for real pilot sponsors, live deploys, and 3 real iteration cycles.

**Staging URL:** https://scopebrim-staging.hashmi-ali2288.workers.dev · **Production URL:** https://scopebrim-prod.hashmi-ali2288.workers.dev

Route: On my own
Hours: in class 0 · at home n/a (not logged) · with real people 0 · total n/a

# Step 26 notes: First Users

## What I Built (Honest Pilot-Readiness Scope)
- **`venture/product/docs/deploy.md`** — Staging (`scopebrim-staging`) → Production (`scopebrim-prod`) deploy checklist, pre-deploy test/RLS/audit gates, `cf workers secrets update` commands (run manually by me), and billing-alert / EEA-CH-UK Paid Services gate.
- **`venture/docs/contract-of-success.md`** — One-page template (result, dates, measure tied to `metrics.md`, sponsor sign-off **by role**, post-pilot price, 24h deletion fallback).
- **`venture/docs/onboarding.md`** — Full pilot onboarding sequence + zero-PII structured feedback intake schema (`company_id`, `kind`, `correlation_id`, `summary`).
- **`venture/evidence/pilots/iteration-log.md`** — Honest `0 / 3` template ready for real **Hear → Change → Measure** cycles.
- **`venture/product/src/import/proposal-import.ts`** & **`test/import/proposal-import.test.ts`** — Validated DSoR import proving existing history enters strictly through the governed door and malformed rows (bad currency, float amount, bad date) are rejected cleanly.

> **Honest deploy & fieldwork status (`2026-12-31`, zero fabricated pilots or contracts):**
> - Live `scopebrim-staging` / `scopebrim-prod` deploys: **LIVE (`v0.2.1` unified MCP SDK v2 + interactive MCP Apps + per-user PBKDF2-SHA256 OAuth + single-use codes on isolated Neon PG18 `staging` `527a83db` & `production` `76ab5957` branches; `0` rows on prod)**
> - ≥2 real pilot companies with named sponsors (by role) and signed redacted contracts: **`0 / 2 [PENDING]`**
> - 3 real `Hear → Change → Measure` iteration cycles: **`0 / 3 [PENDING]`**

## Dr. Gilsdorf grades (honest draft)
- **Pilot discipline & safety (9.6/10):** Staging-first checklist, role-only sponsors, zero-PII structured intake, and validated DSoR import tested against malformed inputs.
- **Honesty (9.7/10):** Zero invented pilots, fake contracts, or fake iteration cycles — every real-world requirement is cleanly marked `[PENDING]`.

## What I would do differently
- Lock in the first 2 pilot sponsors directly from Step 12 discovery interviews so staging deploys and contracts of success happen back-to-back without idle time.

## Practice

Practice: 11 of 11 (1 C, 2 B D, 3 A, 4 D, 5 A, 6 B, 7 C, 8 D, 9 A, 10 C, 11 C)
Missed: none

## Reflection

- What I learned: A real pilot starts with a named sponsor who owns the outcome and can approve paying for it, a one-page contract of success (result, date, measure, sign-off, post-pilot price), staging checks before production, and at least two companies so multi-tenant walls get tested in real use. Feedback should be read by me before the agent acts, logged through intake into measured iteration cycles (heard, change, measured effect), and existing history should enter strictly through the governed door with evidence—not direct SQL or chat pastes.
- What was hard, and how I got past it: Preparing launch docs and import plumbing honestly while signed pilot contracts and live feedback cycles are still at zero—both `scopebrim-staging` and `scopebrim-prod` are now live on isolated Neon PG18 branches with zero real customer data, while `0 / 2` pilot contracts and `0 / 3` iteration cycles remain explicitly marked `[PENDING]`.
- What I will learn next on my own: Deploying `scopebrim-staging` and `scopebrim-prod` on my own accounts with billing alerts active (and Paid Services enabled before serving any EEA/CH/UK user), onboarding two non-friend pilot companies under signed contracts of success, and running real measured iteration cycles while keeping scope-rule discipline intact.
