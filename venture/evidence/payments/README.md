# Payment Evidence — ScopeBrim (`venture/evidence/payments/`)

> **Status (`2026-12-31`):** **`0` paying customers · `$0.00` live charges collected.**
>
> This folder is reserved for redacted payment receipts, first-invoice exports, and webhook delivery proofs (strictly zero customer names, card details, emails, or PII) once the first agency pilot converts to a paid plan (`Solo Starter $20/mo` or `Agency Team $89/mo`) per Step 37 (`venture/docs/billing.md`).
>
> - **Automated billing & idempotency proofs (offline):** `venture/product/test/billing/metered-billing.test.ts` (`4/4` tests passing — exact metered totals, rejected draft = `$0`, duplicate webhook idempotency, `PAYMENT_REQUIRED` + external URL checkout gate).
> - **Live payment processor setup:** `[PENDING first paying pilot conversion]`
