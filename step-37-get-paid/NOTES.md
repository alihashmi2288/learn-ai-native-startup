Done when: ScopeBrim meters accepted results only with idempotency keys, isolates invoices per company, handles upheld disputes via append-only credits, enforces a server-side paid check (read-only when unpaid) with external MCP URL-mode payment links (never in chat), and documents pricing, order form, terms, renewal, and honest Pakistan cross-border payment options.

# Step 37 — Get Paid

## What I built

- **`venture/product/src/billing/metered-billing.ts`** — `PLANS` (`unpaid_read_only`, `solo_starter $20/mo` incl. 5 + `$4.00`, `agency_team $89/mo` incl. 30 + `$3.50`), `BillingLedger` (rejected drafts = `$0`, scoped idempotency keys charge once, append-only credits preserve usage audit trail, strict per-company invoices), and `checkPaidAccess()` returning MCP **URL-mode elicitation** outside chat (zero card details in chat).
- **`venture/product/test/billing/metered-billing.test.ts`** — 4 Vitest tests verifying rejected drafts, idempotent reporting, read-only unpaid gating + URL-mode elicitation, Q7 exhibit (`$49 + 6 × $3 = $67`), cross-tenant invoice isolation, and append-only dispute credits.
- **`venture/docs/`** — `pricing.md` (incl. `$4.00`/`$2.97` Step 36 floor re-check + all-channel `checkPaidAccess()` gating note), `order-form.md` (lawyer review note), `terms.md` (lawyer review note), `renewal.md` (Contract of Success → renewal, `0` real invoices yet), and `payments-from-abroad.md` (Pakistan guide: Stripe standard unavailable, Stripe Managed Payments excludes PK/UAE, Lemon Squeezy excluded after Nov 16 2026 shutdown notice, Dodo excludes PK, Wise PKR individual-IBAN-only limit, Paddle/Polar/Creem & US LLC dual-jurisdiction caveats to verify officially).
- **`venture/product/docs/stores.md` & `deletion.md`** — added Store #13 (`BillingLedger`, `companyId`, CI map) and statutory accounting/tax retention note for invoices & append-only credits.
- **`venture/docs/decision-log.md`** — recorded Step 37 pricing & payment-flow decision (`Who decided: Me`).

## Offline / Test Mode vs. Live Status (Honest Boundaries)

- **Verified offline (`0` spend, zero real money):** `npm run typecheck` (`0` errors), `npm test` (**88/88 passed** across **19 test files**, `11.81s`), and `check.py secrets`/`people` (**`0` exceptions** across all 9 files).
- **Pending live setup:** Stripe test-mode live API keys (or chosen MoR/US LLC processor sandbox once Pakistan cross-border entity choice is finalized), lawyer review of `order-form.md` / `terms.md`, and first real redacted invoice in `venture/evidence/payments/`.

## Gilsdorf Grades (Self-Assessment)

| Criterion | Grade | Evidence |
| --- | --- | --- |
| Accepted-result metering & idempotency | 9.2/10 (A) | Rejected drafts = `$0`; duplicate `idempotencyKey` ignored; append-only credits |
| Server-side paid check & payment outside chat | 9.2/10 (A) | Unpaid = read-only; MCP URL-mode elicitation link, zero card details in chat |
| Honest cross-border docs | 9.2/10 (A) | Explicitly flags Stripe Pakistan availability + tax/lawyer review pending |
| Live processor sandbox & real invoice | Incomplete (honest) | `0` real paid invoices yet; offline adapter tested first |

## What I would do differently

- Confirm Pakistan cross-border entity/MoR approval early before promising EU/UK customers live card invoicing dates.

## Practice Questions

Practice: 10 of 10 (Domain 7, Unit Economics, Pricing and Growth — 7.1 Pricing per Result and Getting Paid; Q7 check: `$49 + (26 − 20) × $3 = $49 + $18 = $67`)
Missed: none

## Reflection

- What I learned: Charging per accepted result keeps billing fair (rejected drafts cost $0), while server-side payment checks on every call and channel keep unpaid workspaces read-only. Keeping checkout outside chat via MCP URL-mode elicitation protects card handling, append-only credits keep usage rows and books reconciled on disputes, and foreign payment routes must be checked against official provider documentation and a qualified adviser before sending the first invoice.
- What was hard, and how I got past it: Planning honest pricing and Pakistan cross-border billing while staying in test mode with zero paying customers—I wired `BillingLedger`, idempotency keys, append-only credits, and URL-mode elicitation offline (88/88 tests across 19 files), kept lawyer-review notices on every commercial draft, and flagged direct Stripe limits plus MoR/entity checks honestly in `payments-from-abroad.md`.
- What I will learn next on my own: Confirming live payout eligibility, KYC, and tax treatment directly on Paddle/Polar official docs and with a qualified adviser in Pakistan, wiring a real test-mode checkout + webhook flow into staging, and re-checking my `$2.97` (`agency_team`) / `$4.00` (`solo_starter`) included-unit prices against real Step 36 gross-margin floors once human QA minutes are measured.
